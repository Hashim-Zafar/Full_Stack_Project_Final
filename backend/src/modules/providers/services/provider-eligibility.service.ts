import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { AccountStatus, VerificationStatus } from '../../../common/enums';
import { ProviderAvailability, ProviderService } from '../../../database/entities';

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
    // Pakistan currently uses UTC+05:00 year-round.
    const local = new Date(scheduledAt.getTime() + 5 * 60 * 60 * 1000);
    const start = local.getUTCHours() * 60 + local.getUTCMinutes();
    const minutes = (time: string) => Number(time.split(':')[0]) * 60 + Number(time.split(':')[1]);
    const slots = await manager
      .getRepository(ProviderAvailability)
      .findBy({ providerId, dayOfWeek: local.getUTCDay() });
    if (
      !slots.some(
        (slot) =>
          minutes(slot.startTime) <= start && minutes(slot.endTime) >= start + durationMinutes,
      )
    ) {
      throw new ConflictException('Outside provider working hours');
    }
  }
}
