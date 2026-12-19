import { BadRequestException } from '@nestjs/common';

export function parseInstant(value: string, field: string): Date {
  const date = new Date(value);
  if (!Number.isFinite(date.getTime()))
    throw new BadRequestException(`${field} is not a valid time`);
  return date;
}

/** HH:mm:ss from Postgres `time` columns shown as HH:mm, like provider hours. */
export function toHourMinute(time: string): string {
  return time.slice(0, 5);
}
