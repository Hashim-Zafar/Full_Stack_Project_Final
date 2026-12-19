import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { AccountStatus, VerificationStatus } from '../../../common/enums';
import { ProviderAvailability, ProviderService } from '../../../database/entities';
import { fitsWeeklyHours } from '../helpers/weekly-coverage';

@Injectable()
export class ProviderEligibilityService {
  constructor(private readonly db: DataSource) {}

  async assertCanAcceptRequest(
    providerId: string,
    serviceId: string,
    scheduledAt?: Date,
    durationMinutes = 60,
    manager: EntityManager = this.db.manager,
  ): Promise<void> {
    const offering = await manager.getRepository(ProviderService).findOne({
      where: { providerId, serviceId },
      relations: { provider: { user: true }, service: { category: true } },
    });
    if (!offering) throw new NotFoundException('Provider does not offer this service');
    const { provider, service } = offering;
    if (
      provider.verificationStatus !== VerificationStatus.APPROVED ||
      provider.user.accountStatus !== AccountStatus.ACTIVE ||
      !service.isActive ||
      !service.category.isActive
    )
      throw new ConflictException('Provider or service unavailable');
    if (!scheduledAt) {
      if (!provider.isOnline) throw new ConflictException('Provider is offline');
      return;
    }
    if (
      !Number.isFinite(scheduledAt.getTime()) ||
      !Number.isInteger(durationMinutes) ||
      durationMinutes < 15 ||
      durationMinutes > 480
    )
      throw new ConflictException('Invalid scheduled time or duration');
    // Caller performs the future-time and overlap checks in its request transaction.
    const slots = await manager.getRepository(ProviderAvailability).findBy({ providerId });
    if (!fitsWeeklyHours(slots, scheduledAt, durationMinutes))
      throw new ConflictException('Outside provider working hours');
  }
}
