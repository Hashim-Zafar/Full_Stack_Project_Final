import { ConflictException, Injectable } from '@nestjs/common';
import { EntityManager, In, Not } from 'typeorm';
import { RequestType } from '../../../common/enums';
import { ServiceRequest } from '../../../database/entities';
import { ACTIVE_JOB_STATUSES } from '../../../common/constants/booking.constants';
import { immediateAcceptedTimes } from '../../../common/helpers/accepted-times';
import { hasBookingConflict } from '../../../common/helpers/booking-conflicts';

/** Acceptance holds the provider profile lock while this check runs. */
@Injectable()
export class BookingConflictService {
  async assertNoConflict(manager: EntityManager, candidate: ServiceRequest, now: Date) {
    const active = await manager.getRepository(ServiceRequest).find({
      where: {
        providerId: candidate.providerId,
        status: In([...ACTIVE_JOB_STATUSES]),
        id: Not(candidate.id),
      },
    });
    const start = candidate.requestType === RequestType.IMMEDIATE ? now : candidate.scheduledAt;
    if (!start) throw new ConflictException('Scheduled request has no start time');
    if (
      hasBookingConflict(
        active,
        start,
        candidate.durationMinutes,
        now,
        candidate.requestType,
        await immediateAcceptedTimes(manager, active),
      )
    ) {
      throw new ConflictException('Provider already has a booking during this time');
    }
  }
}
