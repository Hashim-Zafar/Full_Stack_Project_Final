import { ConflictException, Injectable, UnprocessableEntityException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { QuotationStatus, RequestStatus } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { Quotation, QuotationItem } from '../../../database/entities';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { RequestAccessService } from '../../requests/services/request-access.service';
import { RequestStatusService } from '../../requests/services/request-status.service';
import { MAX_DB_INTEGER, QUOTABLE_STATUSES } from '../constants/quotation.constants';
import { CreateQuotationDto } from '../dto/create-quotation.dto';
import { calculateQuotationTotal } from '../helpers/quotation-total.helper';
import { QuotationView } from '../types/quotation-view';
import { QuotationReaderService } from './quotation-reader.service';

@Injectable()
export class QuotationSubmissionService {
  constructor(
    private readonly db: DataSource,
    private readonly access: RequestAccessService,
    private readonly statuses: RequestStatusService,
    private readonly reader: QuotationReaderService,
    private readonly notifications: NotificationsService,
  ) {}

  async list(user: AuthenticatedUser, requestId: string): Promise<QuotationView[]> {
    await this.access.findForUser(user, requestId);
    return this.reader.listForRequest(requestId);
  }

  /**
   * Creates the next quotation version. The request row lock makes the version number and the
   * "one PENDING quotation" rule safe; a partial unique index backs the rule up in the database.
   */
  async submit(
    user: AuthenticatedUser,
    requestId: string,
    dto: CreateQuotationDto,
  ): Promise<QuotationView> {
    const totalAmount = calculateQuotationTotal(dto.items);
    if (totalAmount > MAX_DB_INTEGER)
      throw new UnprocessableEntityException('Quotation total exceeds the supported amount');

    return this.db.transaction(async (manager) => {
      const request = await this.access.lockForParticipant(manager, user, requestId);
      await this.access.assertAssignedProvider(user, request, manager);
      if (!QUOTABLE_STATUSES.includes(request.status))
        throw new ConflictException(`Quotations cannot be submitted while ${request.status}`);
      if (await this.statuses.findQuotation(manager, requestId, QuotationStatus.PENDING))
        throw new ConflictException('A quotation is already awaiting customer approval');

      const quotations = manager.getRepository(Quotation);
      const latest = await quotations.findOne({ where: { requestId }, order: { version: 'DESC' } });
      const quotation = await quotations.save(
        quotations.create({
          requestId,
          version: (latest?.version ?? 0) + 1,
          status: QuotationStatus.PENDING,
          totalAmount,
          note: dto.note?.trim() || null,
        }),
      );
      await manager.getRepository(QuotationItem).insert(
        dto.items.map((item) => ({
          quotationId: quotation.id,
          description: item.description.trim(),
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
      );

      // Revisions pause authorised work until the customer decides.
      if (request.status !== RequestStatus.QUOTATION_PENDING)
        await this.statuses.transition(
          manager,
          request,
          RequestStatus.QUOTATION_PENDING,
          user.id,
          `Quotation v${quotation.version} submitted`,
        );
      await this.notifications.notify(manager, {
        userId: request.customerId,
        requestId,
        type: NotificationType.QUOTATION_SUBMITTED,
        message: `Quotation v${quotation.version} is awaiting your approval`,
      });
      const [view] = await this.reader.withItems(manager, [quotation]);
      return view;
    });
  }
}
