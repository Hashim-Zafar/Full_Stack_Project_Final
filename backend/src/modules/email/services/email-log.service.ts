import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { EmailOutbox } from '../../../database/entities';
import { EmailOutboxStatus as Status } from '../../../common/enums';
import { AuditService } from '../../audit/services/audit.service';
import { EmailLogQuery } from '../dto/email-log.query';
import { skipReason } from '../helpers/email-config';
@Injectable()
export class EmailLogService {
  constructor(
    private readonly db: DataSource,
    private readonly audit: AuditService,
  ) {}
  async list(query: EmailLogQuery) {
    const [items, total] = await this.db.getRepository(EmailOutbox).findAndCount({
      where: query.status ? { status: query.status } : {},
      select: {
        id: true,
        eventType: true,
        recipientEmail: true,
        status: true,
        attemptCount: true,
        createdAt: true,
        updatedAt: true,
        nextAttemptAt: true,
        sentAt: true,
        lastError: true,
        resendMessageId: true,
        requestId: true,
        applicationId: true,
      },
      order: { createdAt: 'DESC', id: 'DESC' },
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    });
    return { items, total, page: query.page, limit: query.limit };
  }
  async retry(actor: string, id: string) {
    return this.db.transaction(async (manager) => {
      const repo = manager.getRepository(EmailOutbox);
      const row = await repo.findOne({ where: { id }, lock: { mode: 'pessimistic_write' } });
      if (!row) throw new NotFoundException('Email record not found');
      if (row.status !== Status.FAILED)
        throw new ConflictException('Only failed emails can be retried');
      if (skipReason(row.recipientEmail))
        throw new ConflictException('Email delivery is disabled or recipient is fictional');
      // Resend only guarantees deduplication within 24 hours. Do not automatically resend old uncertain deliveries.
      if (Date.now() - row.createdAt.getTime() >= 23 * 3600000)
        throw new ConflictException(
          'Retry window expired; inspect delivery with the email provider',
        );
      await repo.update(id, {
        status: Status.PENDING,
        attemptCount: 0,
        nextAttemptAt: new Date(),
        leaseUntil: null,
        lastError: null,
      });
      await this.audit.record(actor, 'EMAIL_RETRY', 'EmailOutbox', id, null, manager);
      return { id, status: Status.PENDING };
    });
  }
}
