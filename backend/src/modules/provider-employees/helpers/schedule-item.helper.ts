import { ServiceRequest } from '../../../database/entities';
import { expectedJobWindow } from '../../provider-capacity/helpers/job-window.helper';
import { ScheduleItem } from '../types/provider-operations.types';

/** Needs `service` and `assignedEmployee` relations loaded. */
export function toScheduleItem(
  job: ServiceRequest,
  acceptedTimes: ReadonlyMap<string, Date>,
): ScheduleItem {
  const window = expectedJobWindow(job, acceptedTimes);
  return {
    requestId: job.id,
    assignedEmployeeId: job.assignedEmployeeId,
    assignedEmployeeName: job.assignedEmployee?.name ?? null,
    status: job.status,
    requestType: job.requestType,
    start: window.start,
    end: window.end,
    serviceName: job.service?.name ?? '',
    recipientName: job.recipientName,
  };
}

export function byStart(a: ScheduleItem, b: ScheduleItem): number {
  return a.start.getTime() - b.start.getTime() || a.requestId.localeCompare(b.requestId);
}
