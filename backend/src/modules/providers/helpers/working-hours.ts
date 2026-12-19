import { BadRequestException } from '@nestjs/common';
import { WorkingHourDto } from '../dto/working-hours.dto';

export function validateWorkingHours(slots: WorkingHourDto[]) {
  const sorted = [...slots].sort(
    (a, b) => a.dayOfWeek - b.dayOfWeek || a.startTime.localeCompare(b.startTime),
  );
  for (let i = 0; i < sorted.length; i++) {
    const slot = sorted[i],
      previous = sorted[i - 1];
    if (slot.startTime >= slot.endTime)
      throw new BadRequestException('Working hours must end after they start');
    if (previous && previous.dayOfWeek === slot.dayOfWeek && previous.endTime > slot.startTime)
      throw new BadRequestException('Working hours cannot overlap');
  }
  return sorted;
}
