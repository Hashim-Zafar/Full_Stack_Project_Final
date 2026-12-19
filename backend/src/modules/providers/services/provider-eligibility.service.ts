import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { RequestType } from '../../../common/enums';
import { ProviderCapacityService } from '../../provider-capacity/services/provider-capacity.service';

/**
 * Backwards-compatible facade (v1 signature). Delegates to the shared capacity rule, so
 * workforce, schedule, leave and conflict checks are identical to discovery and acceptance.
 */
@Injectable()
export class ProviderEligibilityService {
  constructor(
    private readonly db: DataSource,
    private readonly capacity: ProviderCapacityService,
  ) {}

  async assertCanAcceptRequest(
    providerId: string,
    serviceId: string,
    scheduledAt?: Date,
    durationMinutes = 60,
    manager: EntityManager = this.db.manager,
  ): Promise<void> {
    await this.capacity.assertAvailable(
      {
        providerId,
        serviceId,
        requestType: scheduledAt ? RequestType.SCHEDULED : RequestType.IMMEDIATE,
        start: scheduledAt ?? null,
        durationMinutes,
      },
      manager,
    );
  }
}
