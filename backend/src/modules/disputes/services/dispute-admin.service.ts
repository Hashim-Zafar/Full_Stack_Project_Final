import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { DisputeStatus } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { AuditLog, Dispute, ServiceRequest } from '../../../database/entities';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { RequestAccessService } from '../../requests/services/request-access.service';
import { toPage, toSkip } from '../../workflow/shared/helpers/pagination.helper';
import { PaginatedResult } from '../../workflow/shared/types/paginated-result';
import { DisputeQueryDto } from '../dto/dispute-query.dto';
import { ResolveDisputeDto } from '../dto/resolve-dispute.dto';

/**
 * Admin review of disputes. Resolution is recorded only: no automatic settlement or refund,
 * and the request stays DISPUTED as the contract requires.
 */
@Injectable()
export class DisputeAdminService {
  constructor(
    private readonly db: DataSource,
    private readonly access: RequestAccessService,
    private readonly notifications: NotificationsService,
  ) {}

  async list(query: DisputeQueryDto): Promise<PaginatedResult<Dispute>> {
    const [items, total] = await this.db.getRepository(Dispute).findAndCount({
      where: query.status ? { status: query.status } : {},
      order: { createdAt: 'DESC' },
      skip: toSkip(query),
      take: query.limit,
    });
    return toPage(items, total, query);
  }

  async resolve(
    admin: AuthenticatedUser,
    disputeId: string,
    dto: ResolveDisputeDto,
  ): Promise<Dispute> {
    return this.db.transaction(async (manager) => {
      const repository = manager.getRepository(Dispute);
      const dispute = await repository.findOne({
        where: { id: disputeId },
        lock: { mode: 'pessimistic_write' },
      });
      if (!dispute) throw new NotFoundException('Dispute not found');
      if (dispute.status !== DisputeStatus.OPEN)
        throw new ConflictException(`Dispute is already ${dispute.status}`);

      const previousStatus = dispute.status;
      dispute.status = dto.status as DisputeStatus;
      dispute.resolution = dto.resolution.trim();
      await repository.update(dispute.id, {
        status: dispute.status,
        resolution: dispute.resolution,
      });
      // Audit trail of the admin decision (dispute rows only keep the latest state).
      await manager.getRepository(AuditLog).insert({
        actorId: admin.id,
        action: 'DISPUTE_DECIDED',
        entityType: 'Dispute',
        entityId: dispute.id,
        details: { requestId: dispute.requestId, previousStatus, newStatus: dispute.status },
      });

      const request = await manager
        .getRepository(ServiceRequest)
        .findOneByOrFail({ id: dispute.requestId });
      const providerUserId = await this.access.getProviderUserId(request.providerId, manager);
      await this.notifications.notify(
        manager,
        [request.customerId, providerUserId].map((userId) => ({
          userId,
          requestId: request.id,
          type: NotificationType.DISPUTE_UPDATED,
          message: `Dispute ${dispute.status.toLowerCase()}: ${dispute.resolution}`,
        })),
      );
      return dispute;
    });
  }
}
