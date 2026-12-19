import { Injectable } from '@nestjs/common';
import type { OutboundEmail } from '../types/email-event';

@Injectable()
export class ResendTransport {
  async send(email: OutboundEmail): Promise<string> {
    const key = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;
    if (!key || !from) throw new Error('Missing Resend sending configuration');
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + key,
        'Content-Type': 'application/json',
        'Idempotency-Key': email.idempotencyKey,
      },
      body: JSON.stringify({
        from,
        to: [email.recipient],
        subject: email.subject,
        text: email.text,
      }),
      signal: AbortSignal.timeout(10000),
    });
    if (!response.ok) throw new Error('Resend returned HTTP ' + response.status);
    const data = (await response.json()) as { id?: unknown };
    if (typeof data.id !== 'string' || !data.id)
      throw new Error('Resend response missing message ID');
    return data.id;
  }
}
