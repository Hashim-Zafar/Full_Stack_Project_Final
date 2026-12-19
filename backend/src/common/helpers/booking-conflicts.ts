import { RequestStatus, RequestType } from '../enums';
import { ServiceRequest } from '../../database/entities';

/**
 * Discovery and transactional acceptance use the same occupancy policy.
 * Half-open intervals permit back-to-back bookings. Unfinished overdue work
 * gets a conservative rolling estimate instead of freeing the provider.
 */
export function hasBookingConflict(
  active: ServiceRequest[],
  date: Date,
  duration: number,
  now: Date,
  type: RequestType = RequestType.SCHEDULED,
  acceptedTimes: ReadonlyMap<string, Date> = new Map(),
): boolean {
  const candidateStart = date.getTime();
  const candidateEnd = candidateStart + duration * 60000;
  const current = now.getTime();

  return active.some((job) => {
    if (type === RequestType.IMMEDIATE && job.requestType === RequestType.IMMEDIATE) return true;
    const expectedStart =
      job.requestType === RequestType.SCHEDULED && job.scheduledAt
        ? job.scheduledAt.getTime()
        : (acceptedTimes.get(job.id) ?? job.createdAt ?? now).getTime();
    const expectedEnd = expectedStart + job.durationMinutes * 60000;
    let start = expectedStart;
    let end = expectedEnd;

    // Work has already begun early, so the provider occupies time now.
    if (job.status !== RequestStatus.ACCEPTED && expectedStart > current) {
      start = current;
    }
    // A still-active job whose estimate has elapsed must not appear free.
    if (expectedEnd <= current) end = current + job.durationMinutes * 60000;
    return candidateStart < end && start < candidateEnd;
  });
}
