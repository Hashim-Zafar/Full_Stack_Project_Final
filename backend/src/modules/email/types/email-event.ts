export interface EmailEvent {
  eventType: string;
  recipientEmail: string;
  eventKey: string;
  requestId?: string | null;
  applicationId?: string | null;
  notificationId?: string | null;
  templatePayload?: Record<string, unknown>;
}
export interface OutboundEmail {
  recipient: string;
  subject: string;
  text: string;
  idempotencyKey: string;
}
