import { ConflictException, ForbiddenException, Injectable } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { QuotationStatus, RequestStatus, UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { ProviderProfile, Quotation, ServiceRequest } from '../../../database/entities';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { NotificationsService } from '../../notifications/services/notifications.service';
import {
  ADMIN_STATUS_UPDATES,
  CUSTOMER_CANCELLABLE_STATUSES,
  PROVIDER_CANCELLABLE_STATUSES,
  PROVIDER_STATUS_UPDATES,
} from '../constants/request-transitions.constants';
import { UpdateRequestStatusDto } from '../dto/update-request-status.dto';
import { assertDepartureCapacity } from '../helpers/departure-capacity.helper';
import { resumeStatusFor } from '../helpers/request-status.helper';
import { RequestAccessService } from './request-access.service';
import { RequestStatusService } from './request-status.service';

/** Manual progress updates, cancellation and customer completion confirmation. */
@Injectable()
export class RequestLifecycleService {
  constructor(
    private readonly db: DataSource,
    private readonly access: RequestAccessService,
    private readonly statuses: RequestStatusService,
    private readonly notifications: NotificationsService,
  ) {}

  async updateStatus(user: AuthenticatedUser, requestId: string, dto: UpdateRequestStatusDto) {
    return this.db.transaction(async (manager) => {
      const provider =
        user.role === UserRole.PROVIDER && dto.status === RequestStatus.EN_ROUTE
          ? await manager.getRepository(ProviderProfile).findOneOrFail({
              where: { id: await this.access.getProviderProfileId(user.id, manager) },
              lock: { mode: 'pessimistic_write' },
            })
          : null;
      const request = await this.access.lockForParticipant(manager, user, requestId, true);
      const allowed = user.role === UserRole.ADMIN ? ADMIN_STATUS_UPDATES : PROVIDER_STATUS_UPDATES;
      if (user.role === UserRole.CUSTOMER || !allowed[request.status]?.includes(dto.status))
        throw new ForbiddenException(
          `You cannot move this request from ${request.status} to ${dto.status} with this endpoint`,
        );
      if (user.role === UserRole.PROVIDER)
        await this.assertProviderGuards(manager, request, dto.status);

      if (provider) await assertDepartureCapacity(manager, provider, request);
      await this.statuses.transition(manager, request, dto.status, user.id, dto.note);
      await this.notifyParticipants(
        manager,
        user,
        request,
        `Request status changed to ${dto.status}`,
      );
      return request;
    });
  }

  async cancel(user: AuthenticatedUser, requestId: string, reason?: string) {
    return this.db.transaction(async (manager) => {
      const request = await this.access.lockForParticipant(manager, user, requestId);
      const cancellable =
        user.role === UserRole.CUSTOMER
          ? CUSTOMER_CANCELLABLE_STATUSES
          : PROVIDER_CANCELLABLE_STATUSES;
      if (!cancellable.includes(request.status))
        throw new ConflictException(
          `Request cannot be cancelled while ${request.status}; open a dispute instead`,
        );
      if (request.status === RequestStatus.QUOTATION_PENDING) {
        const pausedFrom = await this.statuses.findPausedFromStatus(manager, request.id);
        if (pausedFrom === RequestStatus.IN_PROGRESS)
          throw new ConflictException('Work has already started; open a dispute instead');
      }
      // A pending quotation can no longer be approved once the job is cancelled.
      await manager
        .getRepository(Quotation)
        .update(
          { requestId: request.id, status: QuotationStatus.PENDING },
          { status: QuotationStatus.REJECTED },
        );
      await this.statuses.transition(manager, request, RequestStatus.CANCELLED, user.id, reason);
      await this.notifyParticipants(
        manager,
        user,
        request,
        'The service request was cancelled',
        NotificationType.REQUEST_CANCELLED,
      );
      return request;
    });
  }

  /** The customer confirms the provider's completion exactly once; required before payment. */
  async confirmCompletion(user: AuthenticatedUser, requestId: string) {
    return this.db.transaction(async (manager) => {
      const request = await this.access.lockForParticipant(manager, user, requestId);
      this.access.assertCustomerOwner(user, request);
      if (request.status !== RequestStatus.COMPLETED)
        throw new ConflictException('Only completed requests can be confirmed');
      if (request.completionConfirmedAt)
        throw new ConflictException('Completion already confirmed');
      request.completionConfirmedAt = new Date();
      await manager
        .getRepository(ServiceRequest)
        .update(request.id, { completionConfirmedAt: request.completionConfirmedAt });
      await this.notifyParticipants(
        manager,
        user,
        request,
        'The customer confirmed job completion',
        NotificationType.COMPLETION_CONFIRMED,
      );
      return request;
    });
  }

  private async assertProviderGuards(
    manager: EntityManager,
    request: ServiceRequest,
    to: RequestStatus,
  ) {
    const approved = await this.statuses.findQuotation(
      manager,
      request.id,
      QuotationStatus.APPROVED,
    );
    if (to === RequestStatus.COMPLETED && !approved)
      throw new ConflictException('Completion requires an approved quotation');
    if (request.status !== RequestStatus.QUOTATION_PENDING) return;

    // Resuming after a rejected revision: prior approved work only, nothing awaiting the customer.
    const pending = await this.statuses.findQuotation(manager, request.id, QuotationStatus.PENDING);
    if (pending) throw new ConflictException('A quotation is still awaiting customer approval');
    if (!approved) throw new ConflictException('No approved quotation to resume');
    const expected = resumeStatusFor(await this.statuses.findPausedFromStatus(manager, request.id));
    if (to !== expected) throw new ConflictException(`Work can only resume as ${expected}`);
  }

  private async notifyParticipants(
    manager: EntityManager,
    actor: AuthenticatedUser,
    request: ServiceRequest,
    message: string,
    type = NotificationType.REQUEST_STATUS_CHANGED,
  ) {
    const providerUserId = await this.access.getProviderUserId(request.providerId, manager);
    const recipients = [request.customerId, providerUserId].filter((id) => id !== actor.id);
    await this.notifications.notify(
      manager,
      recipients.map((userId) => ({ userId, requestId: request.id, type, message })),
    );
  }
}
