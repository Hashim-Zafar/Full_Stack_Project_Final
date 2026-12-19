import { BadRequestException, Injectable } from '@nestjs/common';
import { Brackets, DataSource } from 'typeorm';
import {
  ACTIVE_JOB_STATUSES,
  MAX_DURATION_MINUTES,
} from '../../../common/constants/booking.constants';
import { RequestStatus, RequestType } from '../../../common/enums';
import { immediateAcceptedTimes } from '../../../common/helpers/accepted-times';
import { ServiceRequest } from '../../../database/entities';
import { DAY_MS, MAX_CALENDAR_DAYS } from '../constants/provider-operations.constants';
import { ActiveJobsQueryDto, CalendarQueryDto } from '../dto/calendar-query.dto';
import { byStart, toScheduleItem } from '../helpers/schedule-item.helper';
import { parseInstant } from '../helpers/time-input.helper';
import { ScheduleItem } from '../types/provider-operations.types';
import { ProviderOperationsLockService } from './provider-operations-lock.service';

/** Statuses that occupy time on the calendar: booked, running and finished work. */
const CALENDAR_STATUSES: RequestStatus[] = [
  ...ACTIVE_JOB_STATUSES,
  RequestStatus.COMPLETED,
  RequestStatus.SETTLED,
];
/** Immediate jobs are accepted within this time of being created (response window + slack). */
const IMMEDIATE_LOOKBACK_MS = 2 * DAY_MS;

@Injectable()
export class ProviderCalendarService {
  constructor(
    private readonly db: DataSource,
    private readonly locks: ProviderOperationsLockService,
  ) {}

  async calendar(userId: string, query: CalendarQueryDto): Promise<{ items: ScheduleItem[] }> {
    const from = parseInstant(query.from, 'from');
    const to = parseInstant(query.to, 'to');
    if (to <= from) throw new BadRequestException('to must be after from');
    if (to.getTime() - from.getTime() > MAX_CALENDAR_DAYS * DAY_MS)
      throw new BadRequestException(`Calendar range can be at most ${MAX_CALENDAR_DAYS} days`);
    const provider = await this.locks.ownProviderId(this.db.manager, userId);

    const maxJobMs = MAX_DURATION_MINUTES * 60_000;
    const qb = this.db
      .getRepository(ServiceRequest)
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.service', 'service')
      .leftJoinAndSelect('request.assignedEmployee', 'employee')
      .where('request.provider_id = :providerId', { providerId: provider.id })
      .andWhere('request.status IN (:...statuses)', { statuses: CALENDAR_STATUSES })
      .andWhere(
        new Brackets((w) =>
          w
            .where(
              'request.request_type = :scheduled AND request.scheduled_at > :scheduledFrom AND request.scheduled_at < :to',
              {
                scheduled: RequestType.SCHEDULED,
                scheduledFrom: new Date(from.getTime() - maxJobMs),
              },
            )
            .orWhere(
              'request.request_type = :immediate AND request.created_at > :immediateFrom AND request.created_at < :to',
              {
                immediate: RequestType.IMMEDIATE,
                immediateFrom: new Date(from.getTime() - maxJobMs - IMMEDIATE_LOOKBACK_MS),
              },
            ),
        ),
      )
      .setParameter('to', to);
    if (query.employeeId)
      qb.andWhere('request.assigned_employee_id = :employeeId', { employeeId: query.employeeId });
    const jobs = await qb.getMany();
    const accepted = await immediateAcceptedTimes(this.db.manager, jobs);
    const items = jobs
      .map((job) => toScheduleItem(job, accepted))
      .filter((item) => item.start < to && item.end > from)
      .sort(byStart);
    return { items };
  }

  /** Everything accepted and not finished yet, earliest first. */
  async activeJobs(userId: string, query: ActiveJobsQueryDto): Promise<{ items: ScheduleItem[] }> {
    const provider = await this.locks.ownProviderId(this.db.manager, userId);
    const qb = this.db
      .getRepository(ServiceRequest)
      .createQueryBuilder('request')
      .leftJoinAndSelect('request.service', 'service')
      .leftJoinAndSelect('request.assignedEmployee', 'employee')
      .where('request.provider_id = :providerId', { providerId: provider.id })
      .andWhere('request.status IN (:...statuses)', { statuses: [...ACTIVE_JOB_STATUSES] });
    if (query.employeeId)
      qb.andWhere('request.assigned_employee_id = :employeeId', { employeeId: query.employeeId });
    const jobs = await qb.getMany();
    const accepted = await immediateAcceptedTimes(this.db.manager, jobs);
    return { items: jobs.map((job) => toScheduleItem(job, accepted)).sort(byStart) };
  }
}
