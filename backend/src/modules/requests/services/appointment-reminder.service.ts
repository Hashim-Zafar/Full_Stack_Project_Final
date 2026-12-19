import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { RequestStatus, RequestType } from '../../../common/enums';
import { ProviderProfile, ServiceRequest } from '../../../database/entities';
import { NotificationType } from '../../notifications/enums/notification-type.enum';
import { NotificationsService } from '../../notifications/services/notifications.service';

@Injectable()
export class AppointmentReminderService implements OnModuleInit, OnModuleDestroy {
  private timer?: ReturnType<typeof setInterval>;
  private running = false;
  private readonly logger = new Logger(AppointmentReminderService.name);

  constructor(
    private readonly db: DataSource,
    private readonly notifications: NotificationsService,
  ) {}

  onModuleInit() {
    if (process.env.BOOKING_REMINDERS_ENABLED === 'false') return;
    this.timer = setInterval(() => void this.tick(), 60_000);
    this.timer.unref();
  }

  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }

  private async tick() {
    if (this.running) return;
    this.running = true;
    try {
      for (let n = 0; n < 20; n++) if (!(await this.processNext(new Date()))) break;
    } catch (error) {
      this.logger.error('Appointment reminder polling failed', error);
    } finally {
      this.running = false;
    }
  }

  async processNext(now: Date): Promise<boolean> {
    return this.db.transaction(async (manager) => {
      const booking = await manager
        .getRepository(ServiceRequest)
        .createQueryBuilder('r')
        .where('r.status = :status AND r.requestType = :type', {
          status: RequestStatus.ACCEPTED,
          type: RequestType.SCHEDULED,
        })
        .andWhere('r.reminderSentAt IS NULL AND r.scheduledAt > :now AND r.scheduledAt <= :until', {
          now,
          until: new Date(now.getTime() + 3_600_000),
        })
        .orderBy('r.scheduledAt', 'ASC')
        .take(1)
        .setLock('pessimistic_write')
        .setOnLocked('skip_locked')
        .getOne();
      if (!booking) return false;
      const provider = await manager
        .getRepository(ProviderProfile)
        .findOneByOrFail({ id: booking.providerId });
      await this.notifications.notify(
        manager,
        [booking.customerId, provider.userId].map((userId) => ({
          userId,
          requestId: booking.id,
          type: NotificationType.APPOINTMENT_REMINDER,
          message: 'Your scheduled service appointment is due within an hour.',
        })),
      );
      await manager.getRepository(ServiceRequest).update(booking.id, { reminderSentAt: now });
      return true;
    });
  }
}
