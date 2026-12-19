import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { DataSource, LessThan, MoreThan } from 'typeorm';
import {
  EmployeeAvailability,
  EmployeeTimeOff,
  ProviderEmployee,
} from '../../../database/entities';
import { AuditService } from '../../audit/services/audit.service';
import { WorkingHourDto } from '../../providers/dto/working-hours.dto';
import { validateWorkingHours } from '../../providers/helpers/working-hours';
import {
  DAY_MS,
  MAX_TIME_OFF_AHEAD_DAYS,
  MAX_TIME_OFF_DAYS,
} from '../constants/provider-operations.constants';
import { CreateTimeOffDto } from '../dto/create-time-off.dto';
import { parseInstant, toHourMinute } from '../helpers/time-input.helper';
import { AssignmentGuardService } from './assignment-guard.service';
import { ProviderOperationsLockService } from './provider-operations-lock.service';

/** An employee's weekly hours and time off. */
@Injectable()
export class EmployeeScheduleService {
  constructor(
    private readonly db: DataSource,
    private readonly locks: ProviderOperationsLockService,
    private readonly guard: AssignmentGuardService,
    private readonly audit: AuditService,
  ) {}

  async replaceHours(userId: string, employeeId: string, slots: WorkingHourDto[]) {
    const ordered = validateWorkingHours(slots);
    return this.db.transaction(async (manager) => {
      const provider = await this.locks.lockOwnProvider(manager, userId);
      await this.locks.lockEmployee(manager, provider.id, employeeId);
      await this.guard.assertHoursCoverJobs(manager, employeeId, ordered, new Date());
      const repo = manager.getRepository(EmployeeAvailability);
      await repo.delete({ employeeId });
      const saved = await repo.save(ordered.map((slot) => ({ ...slot, employeeId })));
      await this.audit.record(
        userId,
        'PROVIDER_EMPLOYEE_HOURS_UPDATED',
        'ProviderEmployee',
        employeeId,
        { slotCount: saved.length },
        manager,
      );
      return saved.map((s) => ({
        dayOfWeek: s.dayOfWeek,
        startTime: toHourMinute(s.startTime),
        endTime: toHourMinute(s.endTime),
      }));
    });
  }

  /** Current and future leave (past entries are history). */
  async listTimeOff(userId: string, employeeId: string) {
    const provider = await this.locks.ownProviderId(this.db.manager, userId);
    await this.assertOwnEmployee(provider.id, employeeId);
    const items = await this.db.getRepository(EmployeeTimeOff).find({
      where: { employeeId, endsAt: MoreThan(new Date()) },
      order: { startsAt: 'ASC' },
    });
    return {
      items: items.map(({ id, startsAt, endsAt, reason }) => ({ id, startsAt, endsAt, reason })),
    };
  }

  async addTimeOff(userId: string, employeeId: string, dto: CreateTimeOffDto) {
    const startsAt = parseInstant(dto.startsAt, 'startsAt');
    const endsAt = parseInstant(dto.endsAt, 'endsAt');
    const now = new Date();
    if (endsAt <= startsAt) throw new BadRequestException('Time off must end after it starts');
    if (endsAt <= now) throw new BadRequestException('Time off must end in the future');
    if (endsAt.getTime() - startsAt.getTime() > MAX_TIME_OFF_DAYS * DAY_MS)
      throw new BadRequestException(`Time off can be at most ${MAX_TIME_OFF_DAYS} days`);
    if (startsAt.getTime() > now.getTime() + MAX_TIME_OFF_AHEAD_DAYS * DAY_MS)
      throw new BadRequestException(
        `Time off can start at most ${MAX_TIME_OFF_AHEAD_DAYS} days ahead`,
      );

    return this.db.transaction(async (manager) => {
      const provider = await this.locks.lockOwnProvider(manager, userId);
      await this.locks.lockEmployee(manager, provider.id, employeeId);
      const overlapping = await manager.getRepository(EmployeeTimeOff).existsBy({
        employeeId,
        startsAt: LessThan(endsAt),
        endsAt: MoreThan(startsAt),
      });
      if (overlapping) throw new ConflictException('Overlaps existing time off');
      await this.guard.assertLeaveIsFree(manager, employeeId, startsAt, endsAt, now);
      const saved = await manager
        .getRepository(EmployeeTimeOff)
        .save({ employeeId, startsAt, endsAt, reason: dto.reason ?? null });
      await this.audit.record(
        userId,
        'PROVIDER_EMPLOYEE_TIME_OFF_ADDED',
        'EmployeeTimeOff',
        saved.id,
        { employeeId, startsAt, endsAt },
        manager,
      );
      return { id: saved.id, startsAt, endsAt, reason: saved.reason };
    });
  }

  async removeTimeOff(userId: string, employeeId: string, timeOffId: string) {
    return this.db.transaction(async (manager) => {
      const provider = await this.locks.lockOwnProvider(manager, userId);
      await this.locks.lockEmployee(manager, provider.id, employeeId);
      const result = await manager
        .getRepository(EmployeeTimeOff)
        .delete({ id: timeOffId, employeeId });
      if (!result.affected) throw new NotFoundException('Time off not found');
      await this.audit.record(
        userId,
        'PROVIDER_EMPLOYEE_TIME_OFF_REMOVED',
        'EmployeeTimeOff',
        timeOffId,
        { employeeId },
        manager,
      );
      return { deleted: true };
    });
  }

  private async assertOwnEmployee(providerId: string, employeeId: string) {
    const exists = await this.db
      .getRepository(ProviderEmployee)
      .existsBy({ id: employeeId, providerId });
    if (!exists) throw new NotFoundException('Employee not found');
  }
}
