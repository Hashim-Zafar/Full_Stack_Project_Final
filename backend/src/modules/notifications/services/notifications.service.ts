import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource, EntityManager, IsNull } from 'typeorm';
import { Notification } from '../../../database/entities';
import { toPage, toSkip } from '../../workflow/shared/helpers/pagination.helper';
import { PaginatedResult } from '../../workflow/shared/types/paginated-result';
import { NotificationQueryDto } from '../dto/notification-query.dto';
import { NotificationInput } from '../types/notification-input';

@Injectable()
export class NotificationsService {
  constructor(private readonly db: DataSource) {}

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
    if (rows.length > 0) await manager.getRepository(Notification).insert(rows);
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
