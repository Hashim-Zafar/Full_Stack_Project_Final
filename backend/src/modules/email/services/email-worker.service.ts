import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { EmailOutbox } from '../../../database/entities';
import { EmailOutboxStatus as Status } from '../../../common/enums';
import { emailEnabled, skipReason } from '../helpers/email-config';
import { renderEmail } from '../helpers/email-template';
import { ResendTransport } from './resend-transport.service';

const MAX_ATTEMPTS = 5;
@Injectable()
export class EmailWorker implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(EmailWorker.name);
  private timer?: ReturnType<typeof setInterval>;
  private running = false;
  constructor(
    private readonly db: DataSource,
    private readonly transport: ResendTransport,
  ) {}
  onModuleInit() {
    if (emailEnabled()) {
      this.timer = setInterval(() => void this.tick(), 2000);
      this.timer.unref();
    }
  }
  onModuleDestroy() {
    if (this.timer) clearInterval(this.timer);
  }
  private async tick() {
    if (this.running) return;
    this.running = true;
    try {
      await this.processNext();
    } catch {
      this.logger.warn('Email queue processing failed; will retry');
    } finally {
      this.running = false;
    }
  }
  async processNext(now = new Date()): Promise<boolean> {
    if (!emailEnabled()) return false;
    const claimed = await this.db.transaction(async (manager) => {
      const repo = manager.getRepository(EmailOutbox);
      await manager.query(
        `UPDATE email_outbox SET status='FAILED',lease_until=NULL,last_error='Final delivery lease expired',updated_at=now()
        WHERE status='PROCESSING' AND lease_until <= $1 AND attempt_count >= $2`,
        [now, MAX_ATTEMPTS],
      );
      await manager.query(
        `UPDATE email_outbox SET status='FAILED',lease_until=NULL,last_error='Delivery retry window expired',updated_at=now()
          WHERE created_at <= $1 AND
          (status='PENDING' OR status='PROCESSING' AND lease_until <= $2)`,
        [new Date(now.getTime() - 23 * 3600000), now],
      );
      const row = await repo
        .createQueryBuilder('email')
        .where(
          "(email.status = 'PENDING' AND email.next_attempt_at <= :now OR email.status = 'PROCESSING' AND email.lease_until <= :now)",
          { now },
        )
        .andWhere('email.attempt_count < :max', { max: MAX_ATTEMPTS })
        .orderBy('email.next_attempt_at', 'ASC')
        .addOrderBy('email.id', 'ASC')
        .take(1)
        .setLock('pessimistic_write')
        .setOnLocked('skip_locked')
        .getOne();
      if (!row) return null;
      row.status = Status.PROCESSING;
      row.attemptCount += 1;
      row.leaseUntil = new Date(now.getTime() + 60000);
      return repo.save(row);
    });
    if (!claimed) return false;
    const repo = this.db.getRepository(EmailOutbox);
    // A stale worker must not overwrite the result of a newer lease.
    const criteria = { id: claimed.id, status: Status.PROCESSING, leaseUntil: claimed.leaseUntil! };
    const skip = skipReason(claimed.recipientEmail);
    if (skip) {
      await repo.update(criteria, { status: Status.SKIPPED, leaseUntil: null, lastError: skip });
      return true;
    }
    let messageId: string;
    try {
      messageId = await this.transport.send(renderEmail(claimed));
    } catch (error) {
      const raw = error instanceof Error ? error.message : '';
      const sanitized =
        /^Resend returned HTTP \d{3}$|^Missing Resend sending configuration$|^Resend response missing message ID$/.test(
          raw,
        )
          ? raw
          : 'Email transport failed';
      const terminal = claimed.attemptCount >= MAX_ATTEMPTS;
      await repo.update(criteria, {
        status: terminal ? Status.FAILED : Status.PENDING,
        leaseUntil: null,
        lastError: sanitized,
        nextAttemptAt: new Date(now.getTime() + 30000 * 2 ** (claimed.attemptCount - 1)),
      });
      return true;
    }
    await repo.update(criteria, {
      status: Status.SENT,
      leaseUntil: null,
      lastError: null,
      sentAt: new Date(),
      resendMessageId: messageId,
    });
    return true;
  }
}
