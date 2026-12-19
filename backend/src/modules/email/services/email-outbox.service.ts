import { Injectable } from '@nestjs/common';
import { EntityManager } from 'typeorm';
import { EmailOutboxStatus } from '../../../common/enums';
import { skipReason } from '../helpers/email-config';
import type { EmailEvent } from '../types/email-event';

@Injectable()
export class EmailOutboxService {
  async enqueue(manager: EntityManager, events: EmailEvent | EmailEvent[]) {
    const rows = (Array.isArray(events) ? events : [events]).map((event) => {
      const recipientEmail = event.recipientEmail.trim().toLowerCase();
      const reason = skipReason(recipientEmail);
      return {
        ...event,
        recipientEmail,
        templatePayload: event.templatePayload ?? {},
        status: reason ? EmailOutboxStatus.SKIPPED : EmailOutboxStatus.PENDING,
        lastError: reason,
      };
    });
    for (const row of rows) {
      await manager.query(
        `INSERT INTO email_outbox
          (event_type,recipient_email,event_key,request_id,application_id,notification_id,template_payload,status,last_error)
          VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9)
          ON CONFLICT (event_key) DO NOTHING`,
        [
          row.eventType,
          row.recipientEmail,
          row.eventKey,
          row.requestId ?? null,
          row.applicationId ?? null,
          row.notificationId ?? null,
          JSON.stringify(row.templatePayload),
          row.status,
          row.lastError,
        ],
      );
    }
  }
}
