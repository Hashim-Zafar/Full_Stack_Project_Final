import { ConflictException, Injectable, UnprocessableEntityException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RequestStatus } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { ProviderProfile, ServiceRequest } from '../../../database/entities';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { ProviderEligibilityService } from '../../providers/services/provider-eligibility.service';
import { isWithinServiceRadius } from '../helpers/geo-distance.helper';
import { isResponseWindowClosed } from '../helpers/request-status.helper';
import { BookingConflictService } from './booking-conflict.service';
import { RequestAccessService } from './request-access.service';
import { RequestStatusService } from './request-status.service';

/** Provider responses (accept / reject) to a REQUESTED job. */
@Injectable()
export class RequestResponseService {
  constructor(
    private readonly db: DataSource,
    private readonly access: RequestAccessService,
    private readonly statuses: RequestStatusService,
    private readonly conflicts: BookingConflictService,
    private readonly eligibility: ProviderEligibilityService,
    private readonly notifications: NotificationsService,
  ) {}

  async accept(user: AuthenticatedUser, requestId: string): Promise<ServiceRequest> {
    const providerId = await this.access.getProviderProfileId(user.id);
    const outcome = await this.db.transaction(async (manager) => {
      // Lock order: provider profile first, then request. Serialises all acceptances per provider.
      const provider = await manager
        .getRepository(ProviderProfile)
        .findOneOrFail({ where: { id: providerId }, lock: { mode: 'pessimistic_write' } });
      const request = await this.access.lockForParticipant(manager, user, requestId);
      await this.access.assertAssignedProvider(user, request, manager);
      this.assertRequested(request);

      const now = new Date();
      if (isResponseWindowClosed(request, now)) {
        // Committed on purpose so the stale request is visibly closed for both parties.
        await this.statuses.transition(
          manager,
          request,
          RequestStatus.EXPIRED,
          user.id,
          'Response window elapsed',
        );
        return { expired: true as const };
      }
      await this.eligibility.assertCanAcceptRequest(
        providerId,
        request.serviceId,
        request.scheduledAt ?? undefined,
        request.durationMinutes,
        manager,
      );
      if (!isWithinServiceRadius(provider, request))
        throw new UnprocessableEntityException('Service address is outside your service area');
      await this.conflicts.assertNoConflict(manager, request, now);

      await this.statuses.transition(manager, request, RequestStatus.ACCEPTED, user.id);
      await this.notifications.notify(manager, {
        userId: request.customerId,
        requestId: request.id,
        type: NotificationType.REQUEST_ACCEPTED,
        message: 'Your service request was accepted',
      });
      return { expired: false as const, request };
    });
    if (outcome.expired) throw new ConflictException('Request has expired');
    return outcome.request;
  }

  async reject(user: AuthenticatedUser, requestId: string, reason?: string) {
    return this.db.transaction(async (manager) => {
      const request = await this.access.lockForParticipant(manager, user, requestId);
      await this.access.assertAssignedProvider(user, request, manager);
      this.assertRequested(request);
      await this.statuses.transition(manager, request, RequestStatus.REJECTED, user.id, reason);
      await this.notifications.notify(manager, {
        userId: request.customerId,
        requestId: request.id,
        type: NotificationType.REQUEST_REJECTED,
        message: 'The provider declined your service request',
      });
      return request;
    });
  }

  private assertRequested(request: ServiceRequest) {
    if (request.status !== RequestStatus.REQUESTED)
      throw new ConflictException(`Request is ${request.status}, not REQUESTED`);
  }
}
