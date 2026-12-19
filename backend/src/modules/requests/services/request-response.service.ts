import { ConflictException, Injectable, UnprocessableEntityException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RequestStatus } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { ProviderProfile, ServiceRequest } from '../../../database/entities';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { ProviderCapacityService } from '../../provider-capacity/services/provider-capacity.service';
import { assertEmployeeChoice } from '../helpers/employee-assignment.helper';
import { isWithinServiceRadius } from '../helpers/geo-distance.helper';
import { isResponseWindowClosed } from '../helpers/request-status.helper';
import { RequestAccessService } from './request-access.service';
import { RequestStatusService } from './request-status.service';

/** Provider responses (accept / reject) to a REQUESTED job. */
@Injectable()
export class RequestResponseService {
  constructor(
    private readonly db: DataSource,
    private readonly access: RequestAccessService,
    private readonly statuses: RequestStatusService,
    private readonly capacity: ProviderCapacityService,
    private readonly notifications: NotificationsService,
  ) {}

  /**
   * Acceptance is the moment capacity is reserved. Lock order (shared with every employee,
   * schedule and business mutation): provider profile row, then the request row.
   * Accepts for one provider run one at a time; different employees can still take
   * overlapping jobs because conflicts are checked per employee.
   */
  async accept(
    user: AuthenticatedUser,
    requestId: string,
    employeeId?: string,
  ): Promise<ServiceRequest> {
    const providerId = await this.access.getProviderProfileId(user.id);
    const outcome = await this.db.transaction(async (manager) => {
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
      assertEmployeeChoice(provider.businessType, employeeId);
      await this.capacity.assertAvailable(
        {
          providerId,
          serviceId: request.serviceId,
          requestType: request.requestType,
          start: request.scheduledAt,
          durationMinutes: request.durationMinutes,
          excludeRequestId: request.id,
          employeeId,
          now,
        },
        manager,
      );
      if (!isWithinServiceRadius(provider, request))
        throw new UnprocessableEntityException('Service address is outside your service area');

      request.assignedEmployeeId = employeeId ?? null;
      await manager
        .getRepository(ServiceRequest)
        .update(request.id, { assignedEmployeeId: request.assignedEmployeeId });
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
