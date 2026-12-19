import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { DataSource, In } from 'typeorm';
import { ACTIVE_JOB_STATUSES } from '../../../common/constants/booking.constants';
import { ProviderBusinessType, RequestStatus } from '../../../common/enums';
import { ProviderProfile, ServiceRequest } from '../../../database/entities';
import { AuditService } from '../../audit/services/audit.service';
import { UpdateBusinessDto } from '../dto/update-business.dto';
import { ProviderOperationsLockService } from './provider-operations-lock.service';

/** One-way INDEPENDENT -> TEAM upgrade, plus edits to the team's public name and address. */
@Injectable()
export class ProviderBusinessService {
  constructor(
    private readonly db: DataSource,
    private readonly locks: ProviderOperationsLockService,
    private readonly audit: AuditService,
  ) {}

  async update(userId: string, dto: UpdateBusinessDto) {
    return this.db.transaction(async (manager) => {
      const provider = await this.locks.lockOwnProvider(manager, userId);
      if (dto.businessType === ProviderBusinessType.INDEPENDENT) {
        if (provider.businessType === ProviderBusinessType.TEAM)
          throw new ConflictException('Team businesses cannot be downgraded');
        throw new BadRequestException('Already an independent provider');
      }
      const upgrading = provider.businessType === ProviderBusinessType.INDEPENDENT;
      const businessName = dto.businessName ?? provider.businessName;
      if (!businessName) throw new BadRequestException('businessName is required for a team');

      if (upgrading) {
        // Work booked as an individual has no employee: finish or decline it first.
        const pending = await manager.getRepository(ServiceRequest).existsBy({
          providerId: provider.id,
          status: In([RequestStatus.REQUESTED, ...ACTIVE_JOB_STATUSES]),
        });
        if (pending)
          throw new ConflictException(
            'Finish or decline open requests and active jobs before becoming a team',
          );
      }
      provider.businessType = ProviderBusinessType.TEAM;
      provider.businessName = businessName;
      if (dto.businessAddress !== undefined) provider.businessAddress = dto.businessAddress ?? null;
      // A new team has no staff on call yet, so it starts offline.
      if (upgrading) provider.isOnline = false;
      await manager.getRepository(ProviderProfile).save(provider);
      await this.audit.record(
        userId,
        upgrading ? 'PROVIDER_UPGRADED_TO_TEAM' : 'PROVIDER_BUSINESS_UPDATED',
        'ProviderProfile',
        provider.id,
        { businessName },
        manager,
      );
      return {
        id: provider.id,
        businessType: provider.businessType,
        businessName: provider.businessName,
        businessAddress: provider.businessAddress,
        isOnline: provider.isOnline,
      };
    });
  }
}
