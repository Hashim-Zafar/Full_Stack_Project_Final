import { RequestStatus, RequestType } from '../../../common/enums';
import { ProviderAvailability, ServiceRequest } from '../../../database/entities';
import { fitsWeeklyHours, hasConflict } from './availability-filter';

const monday = new Date('2026-12-21T04:30:00Z'); // Monday 09:30 PKT
const shift = (startTime: string, endTime: string) =>
  ({ dayOfWeek: 1, startTime, endTime }) as ProviderAvailability;

describe('availability boundaries', () => {
  it('covers adjacent shifts without treating their boundary as a break', () => {
    expect(fitsWeeklyHours([shift('09:00', '10:00'), shift('10:00', '11:00')], monday, 90)).toBe(
      true,
    );
  });
  it('rejects actual breaks and a one-second overrun', () => {
    expect(fitsWeeklyHours([shift('09:00', '10:00'), shift('10:01', '11:00')], monday, 90)).toBe(
      false,
    );
    expect(fitsWeeklyHours([shift('09:00', '10:30')], new Date('2026-12-21T04:30:01Z'), 60)).toBe(
      false,
    );
  });
  it('keeps overdue unfinished appointments unavailable for immediate requests', () => {
    const now = new Date('2026-12-21T06:00:00Z');
    const job = {
      requestType: RequestType.SCHEDULED,
      status: RequestStatus.IN_PROGRESS,
      scheduledAt: new Date('2026-12-21T04:00:00Z'),
      durationMinutes: 60,
    } as ServiceRequest;
    expect(hasConflict([job], now, 60, now)).toBe(true);
  });
  it('permits non-overlapping adjacent future appointments', () => {
    const now = new Date('2026-12-21T04:00:00Z');
    const job = {
      requestType: RequestType.SCHEDULED,
      status: RequestStatus.ACCEPTED,
      scheduledAt: new Date('2026-12-21T06:00:00Z'),
      durationMinutes: 60,
    } as ServiceRequest;
    expect(hasConflict([job], new Date('2026-12-21T05:00:00Z'), 60, now)).toBe(false);
    expect(hasConflict([job], new Date('2026-12-21T05:30:00Z'), 60, now)).toBe(true);
  });
});
