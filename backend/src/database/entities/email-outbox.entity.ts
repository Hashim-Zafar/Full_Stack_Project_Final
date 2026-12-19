import { Check, Column, Entity, Index, JoinColumn, ManyToOne, Unique } from 'typeorm';
import { BaseEntity } from './base.entity';
import { EmailOutboxStatus } from '../../common/enums';
import { Notification } from './notification.entity';
import { ProviderApplication } from './provider-application.entity';
import { ServiceRequest } from './service-request.entity';

@Entity('email_outbox')
@Unique(['eventKey'])
@Index('idx_email_outbox_status_next_attempt', ['status', 'nextAttemptAt'])
@Index('idx_email_outbox_lease', ['status', 'leaseUntil'])
@Check("status IN ('PENDING','PROCESSING','SENT','FAILED','SKIPPED')")
@Check('attempt_count >= 0')
@Check("jsonb_typeof(template_payload) = 'object'")
export class EmailOutbox extends BaseEntity {
  @Column({ name: 'event_type', type: 'varchar' })
  eventType!: string;

  @Column({ name: 'recipient_email', type: 'text' })
  recipientEmail!: string;

  @Column({ name: 'request_id', type: 'uuid', nullable: true })
  requestId!: string | null;

  @ManyToOne(() => ServiceRequest, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'request_id' })
  request!: ServiceRequest | null;

  @Column({ name: 'application_id', type: 'uuid', nullable: true })
  applicationId!: string | null;

  @ManyToOne(() => ProviderApplication, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'application_id' })
  application!: ProviderApplication | null;

  @Column({ name: 'notification_id', type: 'uuid', nullable: true })
  notificationId!: string | null;

  @ManyToOne(() => Notification, { onDelete: 'RESTRICT', nullable: true })
  @JoinColumn({ name: 'notification_id' })
  notification!: Notification | null;

  @Column({ name: 'template_payload', type: 'jsonb' })
  templatePayload!: Record<string, unknown>;

  @Column({ name: 'event_key', type: 'text' })
  eventKey!: string;

  @Column({ name: 'status', type: 'varchar', default: EmailOutboxStatus.PENDING })
  status!: EmailOutboxStatus;

  @Column({ name: 'attempt_count', type: 'integer', default: 0 })
  attemptCount!: number;

  @Column({ name: 'next_attempt_at', type: 'timestamptz', default: () => 'now()' })
  nextAttemptAt!: Date;

  @Column({ name: 'lease_until', type: 'timestamptz', nullable: true })
  leaseUntil!: Date | null;

  @Column({ name: 'resend_message_id', type: 'text', nullable: true })
  resendMessageId!: string | null;

  @Column({ name: 'last_error', type: 'text', nullable: true })
  lastError!: string | null;

  @Column({ name: 'sent_at', type: 'timestamptz', nullable: true })
  sentAt!: Date | null;
}
