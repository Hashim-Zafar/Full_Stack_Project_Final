import { ServiceRequest } from '../../../database/entities';
import { RequestType, RequestStatus } from '../../../common/enums';
export { fitsWeeklyHours } from '../../providers/helpers/weekly-coverage';

export function hasConflict(requests: ServiceRequest[], date: Date, duration: number, now: Date) {
  const start = date.getTime(),
    end = start + duration * 60000;
  return requests.some((r) => {
    // Active immediate jobs, and overdue scheduled jobs, are still occupied.
    // Until completion we estimate a remaining duration from the current time.
    if (
      r.requestType === RequestType.IMMEDIATE ||
      !r.scheduledAt ||
      r.scheduledAt.getTime() <= now.getTime() ||
      r.status !== RequestStatus.ACCEPTED
    ) {
      const expectedEnd = Math.max(
        now.getTime() + r.durationMinutes * 60000,
        (r.scheduledAt?.getTime() ?? now.getTime()) + r.durationMinutes * 60000,
      );
      return start < expectedEnd && end > now.getTime();
    }
    const otherStart = r.scheduledAt.getTime(),
      otherEnd = otherStart + r.durationMinutes * 60000;
    return start < otherEnd && end > otherStart;
  });
}
