import { ConflictException } from '@nestjs/common';
import { EntityManager, In, Not } from 'typeorm';
import { ACTIVE_JOB_STATUSES } from '../../../common/constants/booking.constants';
import { ProviderBusinessType, RequestStatus, RequestType } from '../../../common/enums';
import { immediateAcceptedTimes } from '../../../common/helpers/accepted-times';
import { hasBookingConflict } from '../../../common/helpers/booking-conflicts';
import { ProviderProfile, ServiceRequest } from '../../../database/entities';

/** Before departure, recheck worker occupancy. An early start extends the planned window;
 * an overdue start uses a fresh duration. Already-started jobs must finish first.
 * The caller must hold the provider and request locks in that order.
 */
export async function assertDepartureCapacity(
  manager: EntityManager,
  provider: ProviderProfile,
  request: ServiceRequest,
  now = new Date(),
) {
  if (provider.businessType === ProviderBusinessType.TEAM && !request.assignedEmployeeId)
    throw new ConflictException('Assign an employee before starting the job');
  const active = await manager.getRepository(ServiceRequest).findBy({
    providerId: provider.id,
    id: Not(request.id),
    status: In([...ACTIVE_JOB_STATUSES]),
    ...(provider.businessType === ProviderBusinessType.TEAM
      ? { assignedEmployeeId: request.assignedEmployeeId! }
      : {}),
  });
  if (active.some((job) => job.status !== RequestStatus.ACCEPTED))
    throw new ConflictException('Finish the current job before starting another');
  const expectedEnd = request.scheduledAt
    ? request.scheduledAt.getTime() + request.durationMinutes * 60000
    : now.getTime();
  const actualDuration = Math.max(request.durationMinutes, (expectedEnd - now.getTime()) / 60000);
  const accepted = await immediateAcceptedTimes(manager, active);
  if (hasBookingConflict(active, now, actualDuration, now, RequestType.SCHEDULED, accepted))
    throw new ConflictException('Starting now would overlap another accepted booking');
}
