import { BadRequestException } from '@nestjs/common';
import { MAX_SCHEDULE_AHEAD_DAYS } from '../constants/booking.constants';

export const EXPLICIT_TIMEZONE = /T.*(?:Z|[+-][0-9]{2}:[0-9]{2})$/i;

export function parseFutureSchedule(value: string, now: Date): Date {
  if (!EXPLICIT_TIMEZONE.test(value))
    throw new BadRequestException('scheduledAt requires an explicit timezone');
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()) || date <= now)
    throw new BadRequestException('scheduledAt must be a valid future timestamp');
  if (date.getTime() > now.getTime() + MAX_SCHEDULE_AHEAD_DAYS * 86400000)
    throw new BadRequestException(`scheduledAt must be within ${MAX_SCHEDULE_AHEAD_DAYS} days`);
  return date;
}
