import { EmailOutbox } from '../../../database/entities';
import type { OutboundEmail } from '../types/email-event';

const subjects: Record<string, string> = {
  APPLICATION_SUBMITTED: 'Provider application submitted',
  APPLICATION_APPROVED: 'Your Haazir provider application was approved',
  APPLICATION_REJECTED: 'Your Haazir provider application was not approved',
  REQUEST_CREATED: 'New service request',
  REQUEST_ACCEPTED: 'Service request accepted',
  REQUEST_EMPLOYEE_CHANGED: 'Your assigned service professional changed',
  APPOINTMENT_REMINDER: 'Your scheduled appointment is coming up',
  REQUEST_REJECTED: 'Service request declined',
  REQUEST_STATUS_CHANGED: 'Booking status updated',
  REQUEST_CANCELLED: 'Booking cancelled',
  COMPLETION_CONFIRMED: 'Completion confirmed',
  QUOTATION_SUBMITTED: 'New quotation awaiting approval',
  QUOTATION_APPROVED: 'Quotation approved',
  QUOTATION_REJECTED: 'Quotation declined',
  PAYMENT_SETTLED: 'Simulated payment settled',
  MESSAGE_RECEIVED: 'New booking message',
  REVIEW_RECEIVED: 'New customer review',
  DISPUTE_OPENED: 'Booking dispute opened',
  DISPUTE_UPDATED: 'Dispute decision recorded',
  PROVIDER_VERIFICATION_CHANGED: 'Provider verification updated',
};
export function renderEmail(row: EmailOutbox): OutboundEmail {
  const payload = row.templatePayload;
  const manager = payload.audience === 'manager';
  const title = subjects[row.eventType] ?? 'Haazir account update';
  const reference = row.requestId ?? row.applicationId;
  let message = manager
    ? 'A new event needs your attention in the platform manager portal.'
    : 'Sign in to Haazir to view the details of this update.';
  if (row.eventType === 'APPLICATION_SUBMITTED' && !manager)
    message = 'Your application is pending review. You can sign in after approval.';
  if (row.eventType === 'APPLICATION_APPROVED')
    message = 'Your account is now ready. Sign in using the email and password you supplied.';
  if (row.eventType === 'APPLICATION_REJECTED')
    message = 'Your application was declined. You may submit a new application.';
  if (row.eventType === 'PROVIDER_VERIFICATION_CHANGED' && typeof payload.status === 'string')
    message =
      'Your provider verification status is now ' + payload.status + '. Sign in for details.';
  if (row.eventType === 'APPOINTMENT_REMINDER')
    message = 'Your scheduled service appointment is due within an hour. Sign in for details.';
  if (row.eventType === 'PAYMENT_SETTLED')
    message = 'A demonstration settlement was recorded. No real money was transferred.';
  const reason =
    row.eventType === 'APPLICATION_REJECTED' && typeof payload.reason === 'string'
      ? '\nReason: ' + payload.reason.slice(0, 500)
      : '';
  return {
    recipient: row.recipientEmail,
    subject: 'Haazir — ' + title,
    text: [
      title,
      message + reason,
      reference ? 'Reference: ' + reference : '',
      'Haazir — service marketplace demonstration',
    ]
      .filter(Boolean)
      .join('\n\n'),
    idempotencyKey: row.id,
  };
}
