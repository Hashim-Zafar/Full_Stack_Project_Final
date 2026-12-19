import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, In, MoreThan } from 'typeorm';
import { ACTIVE_JOB_STATUSES } from '../../../common/constants/booking.constants';
import { ProviderEmployeeStatus } from '../../../common/enums';
import { immediateAcceptedTimes } from '../../../common/helpers/accepted-times';
import {
  EmployeeAvailability,
  EmployeeService,
  EmployeeTimeOff,
  ProviderEmployee,
  ProviderProfile,
  ServiceRequest,
} from '../../../database/entities';
import { AuditService } from '../../audit/services/audit.service';
import { hasOnCallStaff } from '../../providers/helpers/on-call-staff';
import { validateWorkingHours } from '../../providers/helpers/working-hours';
import { toPage } from '../../workflow/shared/helpers/pagination.helper';
import {
  EMPLOYEE_UPCOMING_JOBS,
  MAX_EMPLOYEES_PER_PROVIDER,
} from '../constants/provider-operations.constants';
import { CreateEmployeeDto } from '../dto/create-employee.dto';
import { EmployeeQueryDto } from '../dto/employee-query.dto';
import { UpdateEmployeeDto } from '../dto/update-employee.dto';
import { toHourMinute } from '../helpers/time-input.helper';
import { byStart, toScheduleItem } from '../helpers/schedule-item.helper';
import { EmployeeDetail, EmployeeSummary } from '../types/provider-operations.types';
import { AssignmentGuardService } from './assignment-guard.service';
import { ProviderOperationsLockService } from './provider-operations-lock.service';

/** Team roster: create, view, update and (de)activate employees. No hard delete. */
@Injectable()
export class EmployeeRosterService {
  constructor(
    private readonly db: DataSource,
    private readonly locks: ProviderOperationsLockService,
    private readonly guard: AssignmentGuardService,
    private readonly audit: AuditService,
  ) {}

  async list(userId: string, query: EmployeeQueryDto) {
    const provider = await this.locks.ownProviderId(this.db.manager, userId);
    const [employees, total] = await this.db.getRepository(ProviderEmployee).findAndCount({
      where: { providerId: provider.id, ...(query.status ? { status: query.status } : {}) },
      order: { createdAt: 'ASC', id: 'ASC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return toPage(await this.summaries(this.db.manager, employees), total, query);
  }

  async get(userId: string, employeeId: string): Promise<EmployeeDetail> {
    const provider = await this.locks.ownProviderId(this.db.manager, userId);
    return this.detail(this.db.manager, provider.id, employeeId);
  }

  async create(userId: string, dto: CreateEmployeeDto): Promise<EmployeeDetail> {
    const slots = validateWorkingHours(dto.workingHours);
    return this.db.transaction(async (manager) => {
      const provider = await this.locks.lockTeamProvider(manager, userId);
      const count = await manager
        .getRepository(ProviderEmployee)
        .countBy({ providerId: provider.id });
      if (count >= MAX_EMPLOYEES_PER_PROVIDER)
        throw new ConflictException(
          `A team can have at most ${MAX_EMPLOYEES_PER_PROVIDER} employees`,
        );
      await this.guard.assertOfferedServices(manager, provider.id, dto.serviceIds);

      const employee = await manager.getRepository(ProviderEmployee).save({
        providerId: provider.id,
        name: dto.name,
        phone: dto.phone ?? null,
        status: ProviderEmployeeStatus.ACTIVE,
        isAvailableNow: false,
      });
      await manager
        .getRepository(EmployeeService)
        .save(dto.serviceIds.map((serviceId) => ({ employeeId: employee.id, serviceId })));
      await manager
        .getRepository(EmployeeAvailability)
        .save(slots.map((slot) => ({ ...slot, employeeId: employee.id })));
      await this.audit.record(
        userId,
        'PROVIDER_EMPLOYEE_CREATED',
        'ProviderEmployee',
        employee.id,
        { serviceCount: dto.serviceIds.length, slotCount: slots.length },
        manager,
      );
      return this.detail(manager, provider.id, employee.id);
    });
  }

  async update(
    userId: string,
    employeeId: string,
    dto: UpdateEmployeeDto,
  ): Promise<EmployeeDetail> {
    return this.db.transaction(async (manager) => {
      const provider = await this.locks.lockOwnProvider(manager, userId);
      const employee = await this.locks.lockEmployee(manager, provider.id, employeeId);
      const changes: Record<string, unknown> = {};

      const nextStatus = dto.status ?? employee.status;
      if (nextStatus === ProviderEmployeeStatus.INACTIVE && dto.isAvailableNow === true)
        throw new ConflictException('An inactive employee cannot be available');
      if (
        employee.status === ProviderEmployeeStatus.ACTIVE &&
        nextStatus === ProviderEmployeeStatus.INACTIVE
      )
        await this.guard.assertNoActiveJobs(manager, employee.id);

      if (dto.serviceIds) {
        const current = await manager.getRepository(EmployeeService).findBy({ employeeId });
        const currentIds = current.map((s) => s.serviceId);
        const removed = currentIds.filter((id) => !dto.serviceIds!.includes(id));
        const added = dto.serviceIds.filter((id) => !currentIds.includes(id));
        await this.guard.assertSkillsRemovable(manager, employee.id, removed);
        if (added.length) await this.guard.assertOfferedServices(manager, provider.id, added);
        if (removed.length)
          await manager
            .getRepository(EmployeeService)
            .delete({ employeeId, serviceId: In(removed) });
        if (added.length)
          await manager
            .getRepository(EmployeeService)
            .save(added.map((serviceId) => ({ employeeId, serviceId })));
        changes.serviceIds = { added, removed };
      }

      if (dto.name !== undefined) employee.name = changes.name = dto.name;
      if (dto.phone !== undefined) {
        employee.phone = dto.phone ?? null;
        changes.phoneChanged = true; // the number itself stays out of the audit log
      }
      employee.status = nextStatus;
      if (dto.status !== undefined) changes.status = nextStatus;
      if (dto.isAvailableNow !== undefined)
        employee.isAvailableNow = changes.isAvailableNow = dto.isAvailableNow;
      // The DB check (inactive => not available) is honoured automatically on deactivation.
      if (nextStatus === ProviderEmployeeStatus.INACTIVE) employee.isAvailableNow = false;
      await manager.getRepository(ProviderEmployee).save(employee);
      if (provider.isOnline && !(await hasOnCallStaff(manager, provider.id))) {
        await manager.getRepository(ProviderProfile).update(provider.id, { isOnline: false });
        changes.providerWentOffline = true;
      }
      await this.audit.record(
        userId,
        'PROVIDER_EMPLOYEE_UPDATED',
        'ProviderEmployee',
        employee.id,
        changes,
        manager,
      );
      return this.detail(manager, provider.id, employee.id);
    });
  }

  private async summaries(
    manager: EntityManager,
    employees: ProviderEmployee[],
  ): Promise<EmployeeSummary[]> {
    const ids = employees.map((e) => e.id);
    if (!ids.length) return [];
    const [skills, jobs] = await Promise.all([
      manager.getRepository(EmployeeService).findBy({ employeeId: In(ids) }),
      manager
        .getRepository(ServiceRequest)
        .findBy({ assignedEmployeeId: In(ids), status: In([...ACTIVE_JOB_STATUSES]) }),
    ]);
    return employees.map((e) => ({
      id: e.id,
      name: e.name,
      phone: e.phone,
      status: e.status,
      isAvailableNow: e.isAvailableNow,
      serviceIds: skills.filter((s) => s.employeeId === e.id).map((s) => s.serviceId),
      activeJobCount: jobs.filter((j) => j.assignedEmployeeId === e.id).length,
      createdAt: e.createdAt,
    }));
  }

  private async detail(
    manager: EntityManager,
    providerId: string,
    employeeId: string,
  ): Promise<EmployeeDetail> {
    const employee = await manager
      .getRepository(ProviderEmployee)
      .findOneBy({ id: employeeId, providerId });
    if (!employee) throw new NotFoundException('Employee not found');
    const now = new Date();
    const [[summary], skills, hours, timeOff, jobs] = await Promise.all([
      this.summaries(manager, [employee]),
      manager
        .getRepository(EmployeeService)
        .find({ where: { employeeId }, relations: { service: true } }),
      manager
        .getRepository(EmployeeAvailability)
        .find({ where: { employeeId }, order: { dayOfWeek: 'ASC', startTime: 'ASC' } }),
      manager
        .getRepository(EmployeeTimeOff)
        .find({ where: { employeeId, endsAt: MoreThan(now) }, order: { startsAt: 'ASC' } }),
      manager.getRepository(ServiceRequest).find({
        where: { assignedEmployeeId: employeeId, status: In([...ACTIVE_JOB_STATUSES]) },
        relations: { service: true, assignedEmployee: true },
      }),
    ]);
    const accepted = await immediateAcceptedTimes(manager, jobs);
    return {
      ...summary,
      services: skills
        .map((s) => ({ id: s.serviceId, name: s.service.name }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      workingHours: hours.map((h) => ({
        dayOfWeek: h.dayOfWeek,
        startTime: toHourMinute(h.startTime),
        endTime: toHourMinute(h.endTime),
      })),
      timeOff: timeOff.map((t) => ({
        id: t.id,
        startsAt: t.startsAt,
        endsAt: t.endsAt,
        reason: t.reason,
      })),
      upcomingJobs: jobs
        .map((job) => toScheduleItem(job, accepted))
        .sort(byStart)
        .slice(0, EMPLOYEE_UPCOMING_JOBS),
    };
  }
}
