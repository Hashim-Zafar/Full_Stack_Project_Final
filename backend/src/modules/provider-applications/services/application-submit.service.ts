import { ConflictException, Injectable, Logger } from '@nestjs/common';
import { DataSource } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { normalizeEmail, lockAccountEmail } from '../../../auth/helpers/email-lock';
import { ProviderApplication, ProviderApplicationDocument, User } from '../../../database/entities';
import { ProviderApplicationStatus } from '../../../common/enums';
import { PrivateUploadService } from '../../uploads/services/private-upload.service';
import { EmailOutboxService } from '../../email/services/email-outbox.service';
import { managerEmail } from '../../email/helpers/email-config';
import { assertActiveServices, parseApplication } from '../helpers/application-validation';
@Injectable()
export class ApplicationSubmitService {
  private readonly logger = new Logger(ApplicationSubmitService.name);
  constructor(
    private readonly db: DataSource,
    private readonly uploads: PrivateUploadService,
    private readonly email: EmailOutboxService,
  ) {}
  async submit(data: unknown, files: Express.Multer.File[] = []) {
    const dto = await parseApplication(data, files);
    const email = normalizeEmail(dto.email);
    const stored: string[] = [];
    try {
      const passwordHash = await bcrypt.hash(dto.password, 12);
      return await this.db.transaction(async (manager) => {
        await lockAccountEmail(manager, email);
        if (
          (await manager.getRepository(User).existsBy({ email })) ||
          (await manager
            .getRepository(ProviderApplication)
            .existsBy({ email, status: ProviderApplicationStatus.PENDING }))
        )
          throw new ConflictException('Account or pending application already exists');
        await assertActiveServices(manager, dto.services);
        const app = await manager.save(ProviderApplication, {
          email,
          passwordHash,
          name: dto.name,
          phone: dto.phone,
          businessType: dto.businessType,
          businessName: dto.businessName ?? null,
          businessAddress: dto.businessAddress,
          description: dto.description,
          experienceYears: dto.experienceYears,
          city: dto.city,
          latitude: dto.latitude,
          longitude: dto.longitude,
          serviceRadiusKm: dto.serviceRadiusKm,
          services: dto.services,
          workingHours: dto.workingHours,
        });
        for (let i = 0; i < files.length; i++) {
          const path = await this.uploads.store(files[i]);
          stored.push(path);
          const ext = path.split('.').pop();
          await manager.save(ProviderApplicationDocument, {
            applicationId: app.id,
            documentType: dto.documentTypes[i],
            filePath: path,
            originalName: 'demo-document.' + ext,
            contentType:
              ext === 'pdf' ? 'application/pdf' : ext === 'png' ? 'image/png' : 'image/jpeg',
          });
        }
        await this.email.enqueue(manager, {
          eventType: 'APPLICATION_SUBMITTED',
          recipientEmail: email,
          eventKey: 'application:' + app.id + ':submitted',
          applicationId: app.id,
        });
        const owner = managerEmail();
        if (owner && owner !== email)
          await this.email.enqueue(manager, {
            eventType: 'APPLICATION_SUBMITTED',
            recipientEmail: owner,
            eventKey: 'application:' + app.id + ':manager',
            applicationId: app.id,
            templatePayload: { audience: 'manager' },
          });
        return { id: app.id, status: app.status, submittedAt: app.createdAt };
      });
    } catch (error) {
      await Promise.allSettled(stored.map((path) => this.uploads.remove(path))).then((results) => {
        if (results.some((result) => result.status === 'rejected'))
          this.logger.warn('Application rollback could not remove an uploaded file');
      });
      throw error;
    }
  }
}
