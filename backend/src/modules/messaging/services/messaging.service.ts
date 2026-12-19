import { BadRequestException, ConflictException, Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { AuthenticatedUser } from '../../../common/interfaces/authenticated-user';
import { Message, User } from '../../../database/entities';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { NotificationsService } from '../../notifications/services/notifications.service';
import { RequestAccessService } from '../../requests/services/request-access.service';
import { PaginationQueryDto } from '../../workflow/shared/dto/pagination-query.dto';
import { toPage, toSkip } from '../../workflow/shared/helpers/pagination.helper';
import { PaginatedResult } from '../../workflow/shared/types/paginated-result';
import { MESSAGING_CLOSED_STATUSES } from '../constants/messaging.constants';
import { CreateMessageDto } from '../dto/create-message.dto';
import { MessageView } from '../types/message-view';

const toView = (message: Message, senderName: string | null): MessageView => ({
  id: message.id,
  requestId: message.requestId,
  senderId: message.senderId,
  senderName,
  content: message.content,
  createdAt: message.createdAt,
});

/** In-app conversation between the customer and the assigned provider of one request. */
@Injectable()
export class MessagingService {
  constructor(
    private readonly db: DataSource,
    private readonly access: RequestAccessService,
    private readonly notifications: NotificationsService,
  ) {}

  /** Oldest first so the client can render a chat thread directly. Admins may read. */
  async list(
    user: AuthenticatedUser,
    requestId: string,
    query: PaginationQueryDto,
  ): Promise<PaginatedResult<MessageView>> {
    await this.access.findForUser(user, requestId);
    const [items, total] = await this.db.getRepository(Message).findAndCount({
      where: { requestId },
      relations: { sender: true },
      order: { createdAt: 'ASC' },
      skip: toSkip(query),
      take: query.limit,
    });
    return toPage(
      items.map((m) => toView(m, m.sender?.name ?? null)),
      total,
      query,
    );
  }

  async send(
    user: AuthenticatedUser,
    requestId: string,
    dto: CreateMessageDto,
  ): Promise<MessageView> {
    const content = dto.content.trim();
    if (!content) throw new BadRequestException('Message cannot be empty');
    return this.db.transaction(async (manager) => {
      const request = await this.access.findForUser(user, requestId, {
        allowAdmin: false,
        manager,
      });
      if (MESSAGING_CLOSED_STATUSES.includes(request.status))
        throw new ConflictException(`Messaging is closed for ${request.status} requests`);
      const repository = manager.getRepository(Message);
      const message = await repository.save(
        repository.create({ requestId, senderId: user.id, content }),
      );
      const recipientId = await this.access.getCounterpartUserId(user, request, manager);
      const sender = await manager.getRepository(User).findOneBy({ id: user.id });
      await this.notifications.notify(manager, {
        userId: recipientId,
        requestId,
        type: NotificationType.MESSAGE_RECEIVED,
        message: `New message from ${sender?.name ?? 'a participant'}`,
      });
      return toView(message, sender?.name ?? null);
    });
  }
}
