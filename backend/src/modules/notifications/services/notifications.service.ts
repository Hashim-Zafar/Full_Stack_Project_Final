import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, In, IsNull } from 'typeorm';
import { Notification, User } from '../../../database/entities';
import { toPage, toSkip } from '../../workflow/shared/helpers/pagination.helper';
import { PaginatedResult } from '../../workflow/shared/types/paginated-result';
import { NotificationQueryDto } from '../dto/notification-query.dto';
import { EmailOutboxService } from '../../email/services/email-outbox.service';
import { managerEmail } from '../../email/helpers/email-config';
import type { EmailEvent } from '../../email/types/email-event';
import { NotificationType } from '../enums/notification-type.enum';
import { NotificationInput } from '../types/notification-input';

@Injectable()
export class NotificationsService {
  constructor(
    private readonly db: DataSource,
    private readonly email: EmailOutboxService,
  ) {}

  /**
   * Stores notifications using the caller's transaction manager so a notification is only
   * persisted when the business change that triggered it commits.
   */
  async notify(manager: EntityManager, inputs: NotificationInput | NotificationInput[]) {
    const rows = (Array.isArray(inputs) ? inputs : [inputs]).map((input) => ({
      userId: input.userId,
      requestId: input.requestId ?? null,
      type: input.type,
      message: input.message,
    }));
    if (!rows.length) return;
    const saved = await manager.getRepository(Notification).save(rows);
    const users = await manager.getRepository(User).find({
      where: { id: In([...new Set(rows.map((row) => row.userId))]) },
      select: { id: true, email: true },
    });
    const emails = new Map(users.map((user) => [user.id, user.email.trim().toLowerCase()]));
    const events: EmailEvent[] = [];
    const owner = managerEmail();
    for (const row of saved) {
      const recipient = emails.get(row.userId);
      // Notification text can contain private dispute content. Send a fixed template, not that text.
      if (recipient)
        events.push({
          eventType: row.type,
          recipientEmail: recipient,
          eventKey: 'notification:' + row.id,
          notificationId: row.id,
          requestId: row.requestId,
        });
      if (
        owner &&
        row.requestId &&
        [NotificationType.REQUEST_CREATED, NotificationType.DISPUTE_OPENED].includes(row.type) &&
        !saved.some(
          (other) =>
            other.requestId === row.requestId &&
            other.type === row.type &&
            emails.get(other.userId) === owner,
        )
      ) {
        events.push({
          eventType: row.type,
          recipientEmail: owner,
          eventKey: 'manager:' + row.type + ':' + row.requestId,
          requestId: row.requestId,
          templatePayload: { audience: 'manager' },
        });
      }
    }
    await this.email.enqueue(manager, events);
  }

  async list(userId: string, query: NotificationQueryDto): Promise<PaginatedResult<Notification>> {
    const [items, total] = await this.db.getRepository(Notification).findAndCount({
      where: query.unreadOnly ? { userId, readAt: IsNull() } : { userId },
      order: { createdAt: 'DESC' },
      skip: toSkip(query),
      take: query.limit,
    });
    return toPage(items, total, query);
  }

  async markRead(userId: string, notificationId: string): Promise<Notification> {
    const repository = this.db.getRepository(Notification);
    const notification = await repository.findOneBy({ id: notificationId, userId });
    if (!notification) throw new NotFoundException('Notification not found');
    if (!notification.readAt) {
      notification.readAt = new Date();
      await repository.update(notification.id, { readAt: notification.readAt });
    }
    return notification;
  }

  async markAllRead(userId: string): Promise<{ updated: number }> {
    const result = await this.db
      .getRepository(Notification)
      .update({ userId, readAt: IsNull() }, { readAt: new Date() });
    return { updated: result.affected ?? 0 };
  }
}
