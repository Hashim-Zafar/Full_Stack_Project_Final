import { Injectable } from '@nestjs/common';
import { DataSource, EntityManager, In, MoreThan } from 'typeorm';
import { ACTIVE_JOB_STATUSES } from '../../../common/constants/booking.constants';
import { immediateAcceptedTimes } from '../../../common/helpers/accepted-times';
import {
  EmployeeAvailability,
  EmployeeService,
  EmployeeTimeOff,
  ProviderAvailability,
  ProviderEmployee,
  ProviderProfile,
  ServiceRequest,
} from '../../../database/entities';
import { CapacitySnapshot, ProviderCapacityProfile } from '../types/capacity.types';

const DAY_MS = 86_400_000;

/**
 * Loads everything evaluateProviderCapacity needs for many providers in a fixed number of
 * queries (discovery), or for one provider inside a locked transaction (acceptance).
 */
@Injectable()
export class CapacitySnapshotService {
  constructor(private readonly db: DataSource) {}

  async load(
    providerIds: string[],
    now: Date,
    manager: EntityManager = this.db.manager,
  ): Promise<CapacitySnapshot> {
    const ids = [...new Set(providerIds)];
    if (ids.length === 0) return { providers: new Map(), acceptedTimes: new Map() };

    const [profiles, hours, jobs, employees] = await Promise.all([
      manager.getRepository(ProviderProfile).find({
        where: { id: In(ids) },
        select: { id: true, businessType: true, isOnline: true },
      }),
      manager.getRepository(ProviderAvailability).findBy({ providerId: In(ids) }),
      manager
        .getRepository(ServiceRequest)
        .findBy({ providerId: In(ids), status: In([...ACTIVE_JOB_STATUSES]) }),
      manager.getRepository(ProviderEmployee).findBy({ providerId: In(ids) }),
    ]);
    const employeeIds = employees.map((e) => e.id);
    const [skills, slots, timeOff, acceptedTimes] = await Promise.all([
      employeeIds.length
        ? manager.getRepository(EmployeeService).findBy({ employeeId: In(employeeIds) })
        : [],
      employeeIds.length
        ? manager.getRepository(EmployeeAvailability).findBy({ employeeId: In(employeeIds) })
        : [],
      employeeIds.length
        ? manager.getRepository(EmployeeTimeOff).findBy({
            employeeId: In(employeeIds),
            // Older leave can't overlap any window we evaluate (reassignment looks back < 1 day).
            endsAt: MoreThan(new Date(now.getTime() - DAY_MS)),
          })
        : [],
      immediateAcceptedTimes(manager, jobs),
    ]);

    const providers = new Map<string, ProviderCapacityProfile>();
    for (const profile of profiles) {
      providers.set(profile.id, {
        id: profile.id,
        businessType: profile.businessType,
        isOnline: profile.isOnline,
        hours: hours.filter((h) => h.providerId === profile.id),
        activeJobs: jobs.filter((j) => j.providerId === profile.id),
        employees: employees
          .filter((e) => e.providerId === profile.id)
          .map((e) => ({
            id: e.id,
            status: e.status,
            isAvailableNow: e.isAvailableNow,
            serviceIds: new Set(
              skills.filter((s) => s.employeeId === e.id).map((s) => s.serviceId),
            ),
            slots: slots.filter((s) => s.employeeId === e.id),
            timeOff: timeOff
              .filter((t) => t.employeeId === e.id)
              .map((t) => ({ start: t.startsAt, end: t.endsAt })),
          })),
      });
    }
    return { providers, acceptedTimes };
  }
}
