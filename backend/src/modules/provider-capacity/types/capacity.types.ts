import { ProviderBusinessType, ProviderEmployeeStatus, RequestType } from '../../../common/enums';
import { ServiceRequest } from '../../../database/entities';
import { CapacityReason } from '../enums/capacity-reason.enum';

export interface WeeklySlot {
  dayOfWeek: number;
  startTime: string;
  endTime: string;
}

/** Half-open interval [start, end). */
export interface TimeRange {
  start: Date;
  end: Date;
}

export interface EmployeeCapacityProfile {
  id: string;
  status: ProviderEmployeeStatus;
  isAvailableNow: boolean;
  serviceIds: ReadonlySet<string>;
  slots: WeeklySlot[];
  timeOff: TimeRange[];
}

export interface ProviderCapacityProfile {
  id: string;
  businessType: ProviderBusinessType;
  isOnline: boolean;
  hours: WeeklySlot[];
  activeJobs: ServiceRequest[];
  employees: EmployeeCapacityProfile[];
}

export interface CapacitySnapshot {
  providers: ReadonlyMap<string, ProviderCapacityProfile>;
  acceptedTimes: ReadonlyMap<string, Date>;
}

export interface CapacityQuery {
  serviceId: string;
  requestType: RequestType;
  /** Candidate start: now for new immediate work, the acceptance time when reassigning one. */
  start: Date;
  durationMinutes: number;
  now: Date;
  excludeRequestId?: string;
  employeeId?: string;
}

export type CapacityMode = 'SELF' | 'TEAM';

export interface CapacityResult {
  available: boolean;
  mode: CapacityMode;
  /** Employees free for the job (TEAM only). Empty for independent providers. */
  employeeIds: string[];
  reason: CapacityReason | null;
}

export interface CapacityParams {
  providerId: string;
  serviceId: string;
  requestType: RequestType;
  durationMinutes: number;
  /** Required for SCHEDULED; defaults to now for IMMEDIATE. */
  start?: Date | null;
  excludeRequestId?: string;
  employeeId?: string;
  now?: Date;
}
