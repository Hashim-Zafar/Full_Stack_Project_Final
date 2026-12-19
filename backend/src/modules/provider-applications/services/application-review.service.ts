import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import {
  AccountStatus,
  DemoDocumentType,
  ProviderApplicationStatus as Status,
  UserRole,
  VerificationStatus,
} from '../../../common/enums';
import {
  ProviderApplication,
  ProviderApplicationDocument,
  ProviderAvailability,
  ProviderDocument,
  ProviderProfile,
  ProviderService,
  User,
} from '../../../database/entities';
import { lockAccountEmail } from '../../../auth/helpers/email-lock';
import { AuditService } from '../../audit/services/audit.service';
import { EmailOutboxService } from '../../email/services/email-outbox.service';
import { PrivateUploadService } from '../../uploads/services/private-upload.service';
import { ApplicationDecisionDto, ApplicationListQuery } from '../dto/application-review.dto';
import { assertActiveServices, validateSnapshots } from '../helpers/application-validation';

@Injectable()
export class ApplicationReviewService {
  constructor(
    private readonly db: DataSource,
    private readonly audit: AuditService,
    private readonly email: EmailOutboxService,
    private readonly uploads: PrivateUploadService,
  ) {}
  async list(q: ApplicationListQuery) {
    const [items, total] = await this.db.getRepository(ProviderApplication).findAndCount({
      where: q.status ? { status: q.status } : {},
      select: {
        id: true,
        name: true,
        email: true,
        businessType: true,
        businessName: true,
        city: true,
        services: true,
        status: true,
        createdAt: true,
      },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (q.page - 1) * q.limit,
      take: q.limit,
    });
    return { items, total, page: q.page, limit: q.limit };
  }
  async detail(id: string) {
    const app = await this.db.getRepository(ProviderApplication).findOneBy({ id });
    if (!app) throw new NotFoundException('Application not found');
    const documents = await this.db
      .getRepository(ProviderApplicationDocument)
      .findBy({ applicationId: id });
    return { ...app, documents };
  }
  async download(id: string, documentId: string) {
    const doc = await this.db
      .getRepository(ProviderApplicationDocument)
      .createQueryBuilder('doc')
      .addSelect('doc.filePath')
      .where('doc.id = :documentId AND doc.applicationId = :id', { documentId, id })
      .getOne();
    if (!doc) throw new NotFoundException('Document not found');
    return { buffer: await this.uploads.read(doc.filePath), name: doc.originalName };
  }
  async decide(actor: string, id: string, dto: ApplicationDecisionDto) {
    if (dto.status === Status.REJECTED && !dto.note?.trim())
      throw new BadRequestException('A rejection reason is required');
    return this.db.transaction(async (manager) => {
      const repo = manager.getRepository(ProviderApplication);
      const app = await repo
        .createQueryBuilder('app')
        .addSelect('app.passwordHash')
        .where('app.id = :id', { id })
        .setLock('pessimistic_write')
        .getOne();
      if (!app) throw new NotFoundException('Application not found');
      if (app.status !== Status.PENDING)
        throw new ConflictException('Application already reviewed');
      await lockAccountEmail(manager, app.email);
      let approvedUserId: string | null = null,
        approvedProviderId: string | null = null;
      if (dto.status === Status.APPROVED) {
        if (!app.passwordHash || (await manager.getRepository(User).existsBy({ email: app.email })))
          throw new ConflictException('Account already exists or credentials missing');
        validateSnapshots(app.services, app.workingHours);
        await assertActiveServices(manager, app.services);
        const documents = await manager
          .getRepository(ProviderApplicationDocument)
          .createQueryBuilder('doc')
          .addSelect('doc.filePath')
          .where('doc.applicationId = :id', { id })
          .getMany();
        if (!documents.some((doc) => doc.documentType === DemoDocumentType.DEMO_ID))
          throw new ConflictException('Required demo document missing');
        for (const doc of documents) await this.uploads.read(doc.filePath);
        const user = await manager.save(User, {
          email: app.email,
          passwordHash: app.passwordHash,
          name: app.name,
          phone: app.phone,
          role: UserRole.PROVIDER,
          accountStatus: AccountStatus.ACTIVE,
        });
        const provider = await manager.save(ProviderProfile, {
          userId: user.id,
          businessType: app.businessType,
          businessName: app.businessName,
          businessAddress: app.businessAddress,
          description: app.description,
          experienceYears: app.experienceYears,
          city: app.city,
          latitude: app.latitude,
          longitude: app.longitude,
          serviceRadiusKm: app.serviceRadiusKm,
          verificationStatus: VerificationStatus.APPROVED,
          verificationNote: dto.note ?? null,
          isOnline: false,
        });
        await manager
          .getRepository(ProviderService)
          .insert(app.services.map((service) => ({ ...service, providerId: provider.id })));
        await manager
          .getRepository(ProviderAvailability)
          .insert(app.workingHours.map((hour) => ({ ...hour, providerId: provider.id })));
        await manager.getRepository(ProviderDocument).insert(
          documents.map((doc) => ({
            providerId: provider.id,
            filePath: doc.filePath,
            documentType: doc.documentType,
            verificationStatus: VerificationStatus.APPROVED,
          })),
        );
        approvedUserId = user.id;
        approvedProviderId = provider.id;
      }
      await repo.update(id, {
        status: dto.status,
        decisionNote: dto.note ?? null,
        reviewedById: actor,
        reviewedAt: new Date(),
        passwordHash: null,
        approvedUserId,
        approvedProviderId,
      });
      await this.audit.record(
        actor,
        'PROVIDER_APPLICATION_' + dto.status,
        'ProviderApplication',
        id,
        { status: dto.status, note: dto.note ?? null, approvedProviderId },
        manager,
      );
      await this.email.enqueue(manager, {
        eventType: 'APPLICATION_' + dto.status,
        recipientEmail: app.email,
        eventKey: 'application:' + id + ':decision',
        applicationId: id,
        templatePayload: dto.status === Status.REJECTED ? { reason: dto.note } : {},
      });
      return { id, status: dto.status, approvedUserId, approvedProviderId };
    });
  }
}
