import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { PaymentStatus, QuotationStatus, RequestStatus } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { Payment } from '../../../database/entities';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { RequestAccessService } from '../../requests/services/request-access.service';
import { RequestStatusService } from '../../requests/services/request-status.service';
import { isUniqueViolation } from '../../workflow/shared/helpers/database-error.helper';
import { calculateSettlement } from '../helpers/commission.helper';

/**
 * Simulated settlement: no money moves. The request row lock plus the unique(request_id)
 * constraint make retries and double clicks return the same payment instead of charging twice.
 */
@Injectable()
export class PaymentSettlementService {
  constructor(
    private readonly db: DataSource,
    private readonly access: RequestAccessService,
    private readonly statuses: RequestStatusService,
    private readonly notifications: NotificationsService,
  ) {}

  async settle(user: AuthenticatedUser, requestId: string): Promise<Payment> {
    try {
      return await this.settleOnce(user, requestId);
    } catch (error) {
      if (!isUniqueViolation(error)) throw error;
      return this.findSettled(requestId);
    }
  }

  async getForRequest(user: AuthenticatedUser, requestId: string): Promise<Payment> {
    await this.access.findForUser(user, requestId);
    const payment = await this.db.getRepository(Payment).findOneBy({ requestId });
    if (!payment) throw new NotFoundException('No payment recorded for this request');
    return payment;
  }

  private settleOnce(user: AuthenticatedUser, requestId: string): Promise<Payment> {
    return this.db.transaction(async (manager) => {
      const request = await this.access.lockForParticipant(manager, user, requestId);
      this.access.assertCustomerOwner(user, request);

      const payments = manager.getRepository(Payment);
      const existing = await payments.findOneBy({ requestId });
      if (existing?.status === PaymentStatus.SETTLED) return existing; // idempotent replay
      if (existing) throw new ConflictException(`Payment is ${existing.status}`);

      if (request.status !== RequestStatus.COMPLETED)
        throw new ConflictException('Only completed requests can be settled');
      if (!request.completionConfirmedAt)
        throw new ConflictException('Confirm completion before paying');
      const approved = await this.statuses.findQuotation(
        manager,
        requestId,
        QuotationStatus.APPROVED,
      );
      if (!approved) throw new ConflictException('No approved quotation to settle');

      // Amounts always come from the approved quotation, never from the client.
      const amounts = calculateSettlement(approved.totalAmount);
      const payment = await payments.save(
        payments.create({
          requestId,
          quotationId: approved.id,
          ...amounts,
          status: PaymentStatus.SETTLED,
          settledAt: new Date(),
        }),
      );
      await this.statuses.transition(
        manager,
        request,
        RequestStatus.SETTLED,
        user.id,
        'Simulated payment settled',
      );
      const providerUserId = await this.access.getProviderUserId(request.providerId, manager);
      await this.notifications.notify(manager, [
        {
          userId: providerUserId,
          requestId,
          type: NotificationType.PAYMENT_SETTLED,
          message: `Payment settled. Your earnings: ${amounts.providerEarnings} (minor units)`,
        },
        {
          userId: request.customerId,
          requestId,
          type: NotificationType.PAYMENT_SETTLED,
          message: `Simulated payment of ${amounts.totalAmount} (minor units) completed`,
        },
      ]);
      return payment;
    });
  }

  private async findSettled(requestId: string): Promise<Payment> {
    const payment = await this.db.getRepository(Payment).findOneBy({ requestId });
    if (payment?.status !== PaymentStatus.SETTLED)
      throw new ConflictException('Payment could not be settled');
    return payment;
  }
}
