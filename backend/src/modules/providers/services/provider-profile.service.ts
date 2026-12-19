import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import {
  EmployeeService,
  ProviderProfile,
  ProviderService,
  User,
} from '../../../database/entities';
import {
  AccountStatus,
  ProviderBusinessType,
  ProviderEmployeeStatus,
  VerificationStatus,
} from '../../../common/enums';
import { AuditService } from '../../audit/services/audit.service';
import { UpdateProviderProfileDto } from '../dto/provider-profile.dto';

@Injectable()
export class ProviderProfileService {
  constructor(
    private readonly db: DataSource,
    private readonly audit: AuditService,
  ) {}
  async getByUser(userId: string, manager: EntityManager = this.db.manager, lock = false) {
    const profile = await manager.getRepository(ProviderProfile).findOne({
      where: { userId },
      ...(lock ? { lock: { mode: 'pessimistic_write' as const } } : {}),
    });
    if (!profile) throw new NotFoundException('Provider profile not found');
    if (lock) {
      const user = await manager.getRepository(User).findOneBy({ id: userId });
      if (user?.accountStatus !== AccountStatus.ACTIVE)
        throw new ConflictException('Provider account unavailable');
    }
    return profile;
  }
  async update(userId: string, dto: UpdateProviderProfileDto) {
    if ((dto.latitude === undefined) !== (dto.longitude === undefined))
      throw new BadRequestException('Latitude and longitude must be provided together');
    return this.db.transaction(async (manager) => {
      const profile = await this.getByUser(userId, manager, true);
      Object.assign(profile, dto);
      if ((profile.latitude === null) !== (profile.longitude === null))
        throw new BadRequestException('Latitude and longitude must be provided together');
      await manager.getRepository(ProviderProfile).save(profile);
      await this.audit.record(
        userId,
        'PROVIDER_UPDATED',
        'ProviderProfile',
        profile.id,
        null,
        manager,
      );
      return profile;
    });
  }
  async setOnline(userId: string, isOnline: boolean) {
    return this.db.transaction(async (manager) => {
      const profile = await this.getByUser(userId, manager, true);
      if (isOnline) {
        if (profile.verificationStatus !== VerificationStatus.APPROVED)
          throw new ConflictException('Provider must be approved first');
        if (!profile.city || profile.latitude === null || profile.longitude === null)
          throw new ConflictException('Complete service location first');
        const offerings = await manager
          .getRepository(ProviderService)
          .find({ where: { providerId: profile.id }, relations: { service: { category: true } } });
        const activeServiceIds = offerings
          .filter((o) => o.service.isActive && o.service.category.isActive)
          .map((o) => o.serviceId);
        if (!activeServiceIds.length) throw new ConflictException('Add an active service first');
        if (profile.businessType === ProviderBusinessType.TEAM) {
          // A team takes immediate work only through employees who are on call right now.
          const onCall = await manager
            .getRepository(EmployeeService)
            .createQueryBuilder('skill')
            .innerJoin('skill.employee', 'employee')
            .where('employee.provider_id = :providerId', { providerId: profile.id })
            .andWhere('employee.status = :active', { active: ProviderEmployeeStatus.ACTIVE })
            .andWhere('employee.is_available_now = true')
            .andWhere('skill.service_id IN (:...serviceIds)', { serviceIds: activeServiceIds })
            .getExists();
          if (!onCall)
            throw new ConflictException(
              'Set at least one active, qualified employee as available first',
            );
        }
      }
      profile.isOnline = isOnline;
      await manager.getRepository(ProviderProfile).save(profile);
      await this.audit.record(
        userId,
        'PROVIDER_AVAILABILITY_CHANGED',
        'ProviderProfile',
        profile.id,
        { isOnline },
        manager,
      );
      return profile;
    });
  }
}
