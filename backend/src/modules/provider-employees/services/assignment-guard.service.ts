import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { EntityManager, In } from 'typeorm';
import { ACTIVE_JOB_STATUSES } from '../../../common/constants/booking.constants';
import { RequestType } from '../../../common/enums';
import { immediateAcceptedTimes } from '../../../common/helpers/accepted-times';
import { hasBookingConflict } from '../../../common/helpers/booking-conflicts';
import { ProviderService, ServiceRequest } from '../../../database/entities';
import { fitsWeeklyHours, WeeklyHoursSlot } from '../../providers/helpers/weekly-coverage';

/** Rules that stop staff changes from breaking work that is already accepted. */
@Injectable()
export class AssignmentGuardService {
  activeJobs(manager: EntityManager, employeeId: string): Promise<ServiceRequest[]> {
    return manager.getRepository(ServiceRequest).findBy({
      assignedEmployeeId: employeeId,
      status: In([...ACTIVE_JOB_STATUSES]),
    });
  }

  async assertNoActiveJobs(manager: EntityManager, employeeId: string): Promise<void> {
    if ((await this.activeJobs(manager, employeeId)).length > 0)
      throw new ConflictException(
        'Employee has active or upcoming jobs; reassign or finish them first',
      );
  }

  async assertSkillsRemovable(
    manager: EntityManager,
    employeeId: string,
    removedServiceIds: string[],
  ): Promise<void> {
    if (removedServiceIds.length === 0) return;
    const blocking = (await this.activeJobs(manager, employeeId)).some((job) =>
      removedServiceIds.includes(job.serviceId),
    );
    if (blocking)
      throw new ConflictException('Employee has an active job for a service being removed');
  }

  /** Skills must be services the provider itself offers. */
  async assertOfferedServices(
    manager: EntityManager,
    providerId: string,
    serviceIds: string[],
  ): Promise<void> {
    const offered = await manager
      .getRepository(ProviderService)
      .find({
        where: { providerId, serviceId: In(serviceIds) },
        relations: { service: { category: true } },
      });
    if (
      offered.filter((o) => o.service.isActive && o.service.category.isActive).length !==
      new Set(serviceIds).size
    )
      throw new BadRequestException('Employees can only offer services the provider offers');
  }

  /** New weekly hours must still cover every accepted scheduled job that has not started. */
  async assertHoursCoverJobs(
    manager: EntityManager,
    employeeId: string,
    slots: WeeklyHoursSlot[],
    now: Date,
  ): Promise<void> {
    const uncovered = (await this.activeJobs(manager, employeeId)).some(
      (job) =>
        job.requestType === RequestType.SCHEDULED &&
        job.scheduledAt !== null &&
        job.scheduledAt > now &&
        !fitsWeeklyHours(slots, job.scheduledAt, job.durationMinutes),
    );
    if (uncovered)
      throw new ConflictException('New working hours would leave an accepted job uncovered');
  }

  /** Leave cannot overlap work the employee has already been given. */
  async assertLeaveIsFree(
    manager: EntityManager,
    employeeId: string,
    startsAt: Date,
    endsAt: Date,
    now: Date,
  ): Promise<void> {
    const jobs = await this.activeJobs(manager, employeeId);
    const accepted = await immediateAcceptedTimes(manager, jobs);
    const minutes = Math.ceil((endsAt.getTime() - startsAt.getTime()) / 60_000);
    if (hasBookingConflict(jobs, startsAt, minutes, now, RequestType.SCHEDULED, accepted))
      throw new ConflictException('Employee has an assigned job during this time off');
  }
}
