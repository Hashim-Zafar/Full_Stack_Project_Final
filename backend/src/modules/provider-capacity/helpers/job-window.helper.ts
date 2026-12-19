import { RequestType } from '../../../common/enums';
import { ServiceRequest } from '../../../database/entities';
import { TimeRange } from '../types/capacity.types';
import { rangeFrom } from './time-range.helper';

/**
 * Where a job sits on the calendar: scheduled jobs at their scheduledAt, immediate jobs from
 * the moment they were accepted. Nothing is invented for immediate jobs without history.
 */
export function expectedJobWindow(
  job: Pick<ServiceRequest, 'id' | 'requestType' | 'scheduledAt' | 'createdAt' | 'durationMinutes'>,
  acceptedTimes: ReadonlyMap<string, Date>,
): TimeRange {
  const start =
    job.requestType === RequestType.SCHEDULED && job.scheduledAt
      ? job.scheduledAt
      : (acceptedTimes.get(job.id) ?? job.createdAt);
  return rangeFrom(start, job.durationMinutes);
}
