import { ConflictException, Injectable } from '@nestjs/common';
import { EntityManager, In, Not } from 'typeorm';
import { RequestStatus, RequestType } from '../../../common/enums';
import { RequestStatusHistory, ServiceRequest } from '../../../database/entities';
import { ACTIVE_JOB_STATUSES } from '../constants/request-transitions.constants';
import { windowFrom, windowsOverlap } from '../helpers/time-window.helper';
import { TimeWindow } from '../types/time-window';

/**
 * Detects double booking. Must run inside the acceptance transaction while the provider
 * profile row is locked, so two acceptances for the same provider are evaluated one at a time.
 */
@Injectable()
export class BookingConflictService {
  async assertNoConflict(manager: EntityManager, candidate: ServiceRequest, now: Date) {
    const activeJobs = await manager.getRepository(ServiceRequest).find({
      where: {
        providerId: candidate.providerId,
        status: In([...ACTIVE_JOB_STATUSES]),
        id: Not(candidate.id),
      },
    });
    if (activeJobs.length === 0) return;

    const isImmediate = candidate.requestType === RequestType.IMMEDIATE;
    if (isImmediate && activeJobs.some((job) => job.requestType === RequestType.IMMEDIATE))
      throw new ConflictException('Provider already has an active immediate job');

    const candidateWindow = isImmediate
      ? windowFrom(now, candidate.durationMinutes)
      : windowFrom(candidate.scheduledAt as Date, candidate.durationMinutes);
    const acceptedAt = await this.acceptedTimes(manager, activeJobs);

    const clash = activeJobs.find((job) =>
      windowsOverlap(candidateWindow, this.jobWindow(job, acceptedAt.get(job.id), now)),
    );
    if (clash) throw new ConflictException('Provider already has a booking during this time');
  }

  /**
   * Scheduled jobs occupy [scheduledAt, +duration). An immediate job is expected to occupy
   * [acceptedAt, +duration), extended to "now" if it is still running past that estimate.
   */
  private jobWindow(job: ServiceRequest, acceptedAt: Date | undefined, now: Date): TimeWindow {
    if (job.requestType === RequestType.SCHEDULED && job.scheduledAt)
      return windowFrom(job.scheduledAt, job.durationMinutes);
    const expected = windowFrom(acceptedAt ?? job.createdAt, job.durationMinutes);
    return expected.end < now ? { start: expected.start, end: now } : expected;
  }

  private async acceptedTimes(manager: EntityManager, jobs: ServiceRequest[]) {
    const immediateIds = jobs
      .filter((j) => j.requestType === RequestType.IMMEDIATE)
      .map((j) => j.id);
    const times = new Map<string, Date>();
    if (immediateIds.length === 0) return times;
    const entries = await manager.getRepository(RequestStatusHistory).find({
      where: { requestId: In(immediateIds), newStatus: RequestStatus.ACCEPTED },
    });
    for (const entry of entries) times.set(entry.requestId, entry.createdAt);
    return times;
  }
}
