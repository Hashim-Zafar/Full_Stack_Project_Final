import { ProviderEmployeeStatus, RequestStatus, RequestType } from '../../../common/enums';

export interface EmployeeSummary {
  id: string;
  name: string;
  phone: string | null;
  status: ProviderEmployeeStatus;
  isAvailableNow: boolean;
  serviceIds: string[];
  activeJobCount: number;
  createdAt: Date;
}

export interface EmployeeDetail extends EmployeeSummary {
  services: { id: string; name: string }[];
  workingHours: { dayOfWeek: number; startTime: string; endTime: string }[];
  timeOff: { id: string; startsAt: Date; endsAt: Date; reason: string | null }[];
  upcomingJobs: ScheduleItem[];
}

/** One job on the provider's calendar. No customer phone or address is included. */
export interface ScheduleItem {
  requestId: string;
  assignedEmployeeId: string | null;
  assignedEmployeeName: string | null;
  status: RequestStatus;
  requestType: RequestType;
  start: Date;
  end: Date;
  serviceName: string;
  recipientName: string;
}
