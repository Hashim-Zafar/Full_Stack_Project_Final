import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { EmailOutboxService } from '../../email/services/email-outbox.service';
import { DataSource, In } from 'typeorm';
import { AccountStatus, UserRole, VerificationStatus } from '../../../common/enums';
import { ProviderDocument, ProviderProfile, User } from '../../../database/entities';
import { AuditService } from '../../audit/services/audit.service';
import { AdminUsersQuery, AdminProvidersQuery } from '../dto/admin.query';
import { UpdateAccountStatusDto, VerificationDto } from '../dto/admin-status.dto';

@Injectable()
export class AdminManagementService {
  constructor(
    private readonly db: DataSource,
    private readonly audit: AuditService,
    private readonly email: EmailOutboxService,
  ) {}
  async users(query: AdminUsersQuery) {
    const { page, limit, role, accountStatus } = query;
    const [items, total] = await this.db.getRepository(User).findAndCount({
      where: { ...(role ? { role } : {}), ...(accountStatus ? { accountStatus } : {}) },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }
  async providers(query: AdminProvidersQuery) {
    const { page, limit, verificationStatus } = query;
    const [items, total] = await this.db.getRepository(ProviderProfile).findAndCount({
      where: verificationStatus ? { verificationStatus } : {},
      relations: { user: true },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (page - 1) * limit,
      take: limit,
    });
    return { items, total, page, limit };
  }
  async verify(actor: string, id: string, dto: VerificationDto) {
    if (
      [VerificationStatus.REJECTED, VerificationStatus.SUSPENDED].includes(
        dto.verificationStatus,
      ) &&
      !dto.note?.trim()
    )
      throw new BadRequestException('A reason is required for rejection or suspension');
    return this.db.transaction(async (manager) => {
      const repo = manager.getRepository(ProviderProfile);
      const provider = await repo.findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!provider) throw new NotFoundException('Provider not found');
      const docs = manager.getRepository(ProviderDocument);
      if (dto.verificationStatus === VerificationStatus.APPROVED) {
        const account = await manager.getRepository(User).findOneBy({ id: provider.userId });
        if (account?.accountStatus !== AccountStatus.ACTIVE)
          throw new ConflictException('Provider account is suspended');
        const count = await docs.countBy({
          providerId: id,
          verificationStatus: In([VerificationStatus.PENDING, VerificationStatus.APPROVED]),
        });
        if (!count)
          throw new ConflictException('A demonstration document is required for approval');
        if (!provider.city || provider.latitude === null || provider.longitude === null)
          throw new ConflictException('Provider service location must be configured');
      }
      const previous = provider.verificationStatus;
      provider.verificationStatus = dto.verificationStatus;
      provider.verificationNote = dto.note ?? null;
      if (dto.verificationStatus !== VerificationStatus.APPROVED) provider.isOnline = false;
      await repo.save(provider);
      if (
        [VerificationStatus.APPROVED, VerificationStatus.REJECTED].includes(dto.verificationStatus)
      ) {
        await docs.update(
          {
            providerId: id,
            verificationStatus:
              dto.verificationStatus === VerificationStatus.REJECTED
                ? In([VerificationStatus.PENDING, VerificationStatus.APPROVED])
                : VerificationStatus.PENDING,
          },
          { verificationStatus: dto.verificationStatus },
        );
      }
      await this.audit.record(
        actor,
        'PROVIDER_VERIFICATION_CHANGED',
        'ProviderProfile',
        id,
        { previous, status: dto.verificationStatus, note: dto.note ?? null },
        manager,
      );
      if (previous !== dto.verificationStatus) {
        const account = await manager.getRepository(User).findOneBy({ id: provider.userId });
        if (account)
          await this.email.enqueue(manager, {
            eventType: 'PROVIDER_VERIFICATION_CHANGED',
            eventKey: 'provider-verification:' + randomUUID(),
            recipientEmail: account.email,
            templatePayload: { status: dto.verificationStatus },
          });
      }
      return provider;
    });
  }
  async accountStatus(actor: string, id: string, dto: UpdateAccountStatusDto) {
    if (dto.accountStatus === AccountStatus.SUSPENDED && !dto.note?.trim())
      throw new BadRequestException('A suspension reason is required');
    return this.db.transaction(async (manager) => {
      const repo = manager.getRepository(User);
      // Provider mutations lock profile first, then touch user FKs. Match that ordering.
      const existing = await repo.findOneBy({ id });
      if (!existing) throw new NotFoundException('User not found');
      if (existing.role === UserRole.PROVIDER)
        await manager
          .getRepository(ProviderProfile)
          .findOne({ where: { userId: id }, lock: { mode: 'pessimistic_write' } });
      const user = await repo.findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!user) throw new NotFoundException('User not found');
      if (user.role === UserRole.ADMIN)
        throw new ConflictException('Administrator accounts cannot be changed here');
      const previous = user.accountStatus;
      user.accountStatus = dto.accountStatus;
      await repo.save(user);
      if (dto.accountStatus === AccountStatus.SUSPENDED && user.role === UserRole.PROVIDER) {
        await manager.getRepository(ProviderProfile).update({ userId: id }, { isOnline: false });
      }
      await this.audit.record(
        actor,
        'ACCOUNT_STATUS_CHANGED',
        'User',
        id,
        { previous, status: dto.accountStatus, note: dto.note ?? null },
        manager,
      );
      return user;
    });
  }
}
