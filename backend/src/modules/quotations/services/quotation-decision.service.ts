import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager } from 'typeorm';
import { QuotationStatus, RequestStatus } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { Quotation, ServiceRequest } from '../../../database/entities';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { resumeStatusFor } from '../../requests/helpers/request-status.helper';
import { RequestAccessService } from '../../requests/services/request-access.service';
import { RequestStatusService } from '../../requests/services/request-status.service';

interface LockedDecision {
  request: ServiceRequest;
  quotation: Quotation;
}

/** Customer approval or rejection of the PENDING quotation. */
@Injectable()
export class QuotationDecisionService {
  constructor(
    private readonly db: DataSource,
    private readonly access: RequestAccessService,
    private readonly statuses: RequestStatusService,
    private readonly notifications: NotificationsService,
  ) {}

  async approve(user: AuthenticatedUser, quotationId: string, reason?: string) {
    return this.db.transaction(async (manager) => {
      const { request, quotation } = await this.lockPending(manager, user, quotationId);
      const repository = manager.getRepository(Quotation);
      // The previous approved version stays authoritative until this moment, then is superseded.
      await repository.update(
        { requestId: request.id, status: QuotationStatus.APPROVED },
        { status: QuotationStatus.SUPERSEDED },
      );
      quotation.status = QuotationStatus.APPROVED;
      await repository.update(quotation.id, { status: quotation.status });

      const pausedFrom = await this.statuses.findPausedFromStatus(manager, request.id);
      const note = `Quotation v${quotation.version} approved${reason ? `: ${reason}` : ''}`;
      await this.statuses.transition(manager, request, resumeStatusFor(pausedFrom), user.id, note);
      await this.notifyProvider(manager, request, NotificationType.QUOTATION_APPROVED, note);
      return quotation;
    });
  }

  async reject(user: AuthenticatedUser, quotationId: string, reason?: string) {
    return this.db.transaction(async (manager) => {
      const { request, quotation } = await this.lockPending(manager, user, quotationId);
      quotation.status = QuotationStatus.REJECTED;
      await manager.getRepository(Quotation).update(quotation.id, { status: quotation.status });

      const note = `Quotation v${quotation.version} rejected${reason ? `: ${reason}` : ''}`;
      const approved = await this.statuses.findQuotation(
        manager,
        request.id,
        QuotationStatus.APPROVED,
      );
      // Initial quote rejected: back to inspection. Revision rejected: prior approval still
      // stands and the provider resumes explicitly through PATCH /requests/:id/status.
      if (!approved)
        await this.statuses.transition(manager, request, RequestStatus.INSPECTING, user.id, note);
      await this.notifyProvider(manager, request, NotificationType.QUOTATION_REJECTED, note);
      return quotation;
    });
  }

  /** Lock order matches the rest of the workflow: request row first, then the quotation row. */
  private async lockPending(
    manager: EntityManager,
    user: AuthenticatedUser,
    quotationId: string,
  ): Promise<LockedDecision> {
    const found = await manager.getRepository(Quotation).findOneBy({ id: quotationId });
    if (!found) throw new NotFoundException('Quotation not found');
    const request = await this.access.lockForParticipant(manager, user, found.requestId);
    this.access.assertCustomerOwner(user, request);
    const quotation = await manager
      .getRepository(Quotation)
      .findOneOrFail({ where: { id: quotationId }, lock: { mode: 'pessimistic_write' } });
    if (quotation.status !== QuotationStatus.PENDING)
      throw new ConflictException(`Quotation is already ${quotation.status}`);
    if (request.status !== RequestStatus.QUOTATION_PENDING)
      throw new ConflictException(
        `Request is ${request.status}, not awaiting a quotation decision`,
      );
    return { request, quotation };
  }

  private async notifyProvider(
    manager: EntityManager,
    request: ServiceRequest,
    type: NotificationType,
    message: string,
  ) {
    const userId = await this.access.getProviderUserId(request.providerId, manager);
    await this.notifications.notify(manager, { userId, requestId: request.id, type, message });
  }
}
