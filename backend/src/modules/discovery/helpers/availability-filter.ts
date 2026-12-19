import { ProviderAvailability, ServiceRequest } from '../../../database/entities';
import { RequestType } from '../../../common/enums';

export function fitsWeeklyHours(hours: ProviderAvailability[], date: Date, duration: number) {
  const local = new Date(date.getTime() + 5 * 60 * 60 * 1000);
  const start = local.getUTCHours() * 60 + local.getUTCMinutes() + local.getUTCSeconds() / 60;
  const mins = (time: string) => Number(time.split(':')[0]) * 60 + Number(time.split(':')[1]);
  return hours.some(
    (h) =>
      h.dayOfWeek === local.getUTCDay() &&
      mins(h.startTime) <= start &&
      mins(h.endTime) >= start + duration,
  );
}
export function hasConflict(requests: ServiceRequest[], date: Date, duration: number, now: Date) {
  const start = date.getTime(),
    end = start + duration * 60000;
  return requests.some((r) => {
    if (r.requestType === RequestType.IMMEDIATE) {
      return start < now.getTime() + r.durationMinutes * 60000 && end > now.getTime();
    }
    if (!r.scheduledAt) return false;
    const otherStart = r.scheduledAt.getTime(),
      otherEnd = otherStart + r.durationMinutes * 60000;
    return start < otherEnd && end > otherStart;
  });
}
