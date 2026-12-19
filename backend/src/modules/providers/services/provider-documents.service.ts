import { ConflictException, Injectable, NotFoundException, StreamableFile } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { ProviderDocument, ProviderProfile } from '../../../database/entities';
import { UserRole, VerificationStatus } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { PrivateUploadService } from '../../uploads/services/private-upload.service';
import { AuditService } from '../../audit/services/audit.service';
import { ProviderProfileService } from './provider-profile.service';

@Injectable()
export class ProviderDocumentsService {
  constructor(
    private readonly db: DataSource,
    private readonly uploads: PrivateUploadService,
    private readonly profiles: ProviderProfileService,
    private readonly audit: AuditService,
  ) {}
  async submit(userId: string, documentType: string, file: Express.Multer.File) {
    const key = await this.uploads.store(file);
    try {
      return await this.db.transaction(async (manager) => {
        const profile = await this.profiles.getByUser(userId, manager, true);
        if (profile.verificationStatus === VerificationStatus.SUSPENDED)
          throw new ConflictException('Suspended provider cannot submit documents');
        const repo = manager.getRepository(ProviderDocument);
        if ((await repo.countBy({ providerId: profile.id })) >= 10)
          throw new ConflictException('Demo document limit reached (10 per provider)');
        const doc = await repo.save({
          providerId: profile.id,
          documentType,
          filePath: key,
          verificationStatus: VerificationStatus.PENDING,
        });
        await manager.getRepository(ProviderProfile).update(profile.id, {
          verificationStatus: VerificationStatus.PENDING,
          verificationNote: null,
          isOnline: false,
        });
        await this.audit.record(
          userId,
          'DEMO_DOCUMENT_SUBMITTED',
          'ProviderDocument',
          doc.id,
          null,
          manager,
        );
        return this.metadata(doc);
      });
    } catch (error) {
      await this.uploads.remove(key).catch(() => undefined);
      throw error;
    }
  }
  async list(user: AuthenticatedUser, providerId?: string) {
    const id =
      user.role === UserRole.ADMIN ? providerId : (await this.profiles.getByUser(user.id)).id;
    if (!id || !(await this.db.getRepository(ProviderProfile).existsBy({ id })))
      throw new NotFoundException('Provider not found');
    const docs = await this.db
      .getRepository(ProviderDocument)
      .find({ where: { providerId: id }, order: { createdAt: 'DESC' } });
    return docs.map((d) => this.metadata(d));
  }
  async download(user: AuthenticatedUser, id: string) {
    const doc = await this.db
      .getRepository(ProviderDocument)
      .findOne({ where: { id }, relations: { provider: true } });
    if (!doc || (user.role !== UserRole.ADMIN && doc.provider.userId !== user.id))
      throw new NotFoundException('Document not found');
    const buffer = await this.uploads.read(doc.filePath);
    return new StreamableFile(buffer, {
      type: 'application/octet-stream',
      disposition: 'attachment; filename="demo-verification.' + doc.filePath.split('.').pop() + '"',
    });
  }
  private metadata(doc: ProviderDocument) {
    return {
      id: doc.id,
      providerId: doc.providerId,
      documentType: doc.documentType,
      verificationStatus: doc.verificationStatus,
      createdAt: doc.createdAt,
    };
  }
}
