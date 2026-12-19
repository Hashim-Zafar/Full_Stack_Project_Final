import { ConflictException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AccountStatus, RequestStatus, UserRole } from '../../../common/enums';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { Dispute, User } from '../../../database/entities';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { RequestAccessService } from '../../requests/services/request-access.service';
import { RequestStatusService } from '../../requests/services/request-status.service';
import { DISPUTABLE_STATUSES } from '../constants/dispute.constants';
import { CreateDisputeDto } from '../dto/create-dispute.dto';

/** Participants open at most one dispute per request; the request then becomes DISPUTED. */
@Injectable()
export class DisputeFilingService {
  constructor(
    private readonly db: DataSource,
    private readonly access: RequestAccessService,
    private readonly statuses: RequestStatusService,
    private readonly notifications: NotificationsService,
  ) {}

  async open(user: AuthenticatedUser, requestId: string, dto: CreateDisputeDto): Promise<Dispute> {
    return this.db.transaction(async (manager) => {
      const request = await this.access.lockForParticipant(manager, user, requestId);
      const repository = manager.getRepository(Dispute);
      if (await repository.existsBy({ requestId }))
        throw new ConflictException('A dispute already exists for this request');
      if (!DISPUTABLE_STATUSES.includes(request.status))
        throw new ConflictException(`Requests cannot be disputed while ${request.status}`);
      if (request.status === RequestStatus.QUOTATION_PENDING) {
        const pausedFrom = await this.statuses.findPausedFromStatus(manager, requestId);
        if (pausedFrom !== RequestStatus.IN_PROGRESS)
          throw new ConflictException('Work has not started; cancel the request instead');
      }

      const reason = dto.reason.trim();
      const dispute = await repository.save(
        repository.create({ requestId, raisedById: user.id, reason }),
      );
      await this.statuses.transition(manager, request, RequestStatus.DISPUTED, user.id, reason);

      const admins = await manager.getRepository(User).find({
        where: { role: UserRole.ADMIN, accountStatus: AccountStatus.ACTIVE },
        select: { id: true },
      });
      const counterpartId = await this.access.getCounterpartUserId(user, request, manager);
      await this.notifications.notify(
        manager,
        [counterpartId, ...admins.map((admin) => admin.id)].map((userId) => ({
          userId,
          requestId,
          type: NotificationType.DISPUTE_OPENED,
          message: 'A dispute was opened for this service request',
        })),
      );
      return dispute;
    });
  }

  async listForRequest(user: AuthenticatedUser, requestId: string): Promise<Dispute[]> {
    await this.access.findForUser(user, requestId);
    return this.db.getRepository(Dispute).find({ where: { requestId } });
  }
}
