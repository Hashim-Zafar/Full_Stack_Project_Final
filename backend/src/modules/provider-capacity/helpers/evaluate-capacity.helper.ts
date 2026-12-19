import { ProviderBusinessType, ProviderEmployeeStatus, RequestType } from '../../../common/enums';
import { hasBookingConflict } from '../../../common/helpers/booking-conflicts';
import { fitsWeeklyHours } from '../../providers/helpers/weekly-coverage';
import { CapacityReason } from '../enums/capacity-reason.enum';
import {
  CapacityMode,
  CapacityQuery,
  CapacityResult,
  EmployeeCapacityProfile,
  ProviderCapacityProfile,
} from '../types/capacity.types';
import { rangeFrom, rangesOverlap } from './time-range.helper';

const result = (
  mode: CapacityMode,
  reason: CapacityReason | null,
  employeeIds: string[] = [],
): CapacityResult => ({ available: reason === null, mode, employeeIds, reason });

/**
 * The single capacity rule used by discovery, recommendations, request creation, acceptance
 * and reassignment. Pure: every input is loaded by CapacitySnapshotService.
 * Independent providers are one worker; TEAM capacity is checked per employee.
 */
export function evaluateProviderCapacity(
  provider: ProviderCapacityProfile,
  query: CapacityQuery,
  acceptedTimes: ReadonlyMap<string, Date>,
): CapacityResult {
  const isTeam = provider.businessType === ProviderBusinessType.TEAM;
  const mode: CapacityMode = isTeam ? 'TEAM' : 'SELF';
  const immediate = query.requestType === RequestType.IMMEDIATE;
  // Immediate work relies on the manual on-call switch, even outside weekly hours (v1 rule).
  if (immediate && !provider.isOnline) return result(mode, CapacityReason.OFFLINE);
  if (!immediate && !fitsWeeklyHours(provider.hours, query.start, query.durationMinutes))
    return result(mode, CapacityReason.OUTSIDE_HOURS);

  const jobs = provider.activeJobs.filter((job) => job.id !== query.excludeRequestId);
  if (!isTeam) {
    const busy = hasBookingConflict(
      jobs,
      query.start,
      query.durationMinutes,
      query.now,
      query.requestType,
      acceptedTimes,
    );
    return result(mode, busy ? CapacityReason.PROVIDER_BUSY : null);
  }

  const candidates = query.employeeId
    ? provider.employees.filter((employee) => employee.id === query.employeeId)
    : provider.employees;
  if (query.employeeId && candidates.length === 0)
    return result(mode, CapacityReason.EMPLOYEE_NOT_FOUND);

  const blockers = candidates.map((employee) => ({
    employee,
    blocker: employeeBlocker(employee, jobs, query, acceptedTimes),
  }));
  const free = blockers.filter((b) => b.blocker === null).map((b) => b.employee.id);
  if (free.length > 0) return result(mode, null, free);
  if (query.employeeId) return result(mode, blockers[0].blocker);
  return result(
    mode,
    hasQualifiedStaff(provider, query.serviceId)
      ? CapacityReason.NO_EMPLOYEE_AVAILABLE
      : CapacityReason.NO_QUALIFIED_STAFF,
  );
}

/** A TEAM provider is listed only while at least one active employee offers the service. */
export function hasQualifiedStaff(provider: ProviderCapacityProfile, serviceId: string): boolean {
  return provider.employees.some(
    (e) => e.status === ProviderEmployeeStatus.ACTIVE && e.serviceIds.has(serviceId),
  );
}

function employeeBlocker(
  employee: EmployeeCapacityProfile,
  jobs: ProviderCapacityProfile['activeJobs'],
  query: CapacityQuery,
  acceptedTimes: ReadonlyMap<string, Date>,
): CapacityReason | null {
  const immediate = query.requestType === RequestType.IMMEDIATE;
  if (employee.status !== ProviderEmployeeStatus.ACTIVE) return CapacityReason.EMPLOYEE_INACTIVE;
  if (!employee.serviceIds.has(query.serviceId)) return CapacityReason.EMPLOYEE_NOT_QUALIFIED;
  if (immediate && !employee.isAvailableNow) return CapacityReason.EMPLOYEE_NOT_ON_CALL;
  if (!immediate && !fitsWeeklyHours(employee.slots, query.start, query.durationMinutes))
    return CapacityReason.EMPLOYEE_OUTSIDE_HOURS;
  const window = rangeFrom(query.start, query.durationMinutes);
  if (employee.timeOff.some((off) => rangesOverlap(off, window)))
    return CapacityReason.EMPLOYEE_ON_LEAVE;
  // Only this employee's accepted/active work consumes their capacity.
  const own = jobs.filter((job) => job.assignedEmployeeId === employee.id);
  const busy = hasBookingConflict(
    own,
    query.start,
    query.durationMinutes,
    query.now,
    query.requestType,
    acceptedTimes,
  );
  return busy ? CapacityReason.EMPLOYEE_BUSY : null;
}
