import { Injectable, ServiceUnavailableException } from '@nestjs/common';
import { CLASSIFICATION_PROMPT } from '../constants/classification-prompt';
import { SUPPORT_TOPICS, SupportTopic } from '../constants/support-topics';

@Injectable()
export class AnthropicClassifierService {
  enabled() {
    return Boolean(process.env.ANTHROPIC_API_KEY?.trim());
  }

  async classify(message: string): Promise<SupportTopic> {
    const key = process.env.ANTHROPIC_API_KEY?.trim();
    if (!key) throw new ServiceUnavailableException('Haazir support chat is not configured.');
    try {
      const result = await fetch('https://api.anthropic.com/v1/messages', {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          'x-api-key': key,
          'anthropic-version': '2023-06-01',
        },
        body: JSON.stringify({
          model: process.env.ANTHROPIC_MODEL?.trim() || 'claude-haiku-4-5',
          max_tokens: 32,
          system: CLASSIFICATION_PROMPT,
          messages: [{ role: 'user', content: this.redact(message) }],
        }),
        signal: AbortSignal.timeout(12_000),
      });
      if (!result.ok) throw new Error('Upstream unavailable');
      const data = (await result.json()) as { content?: { type: string; text?: string }[] };
      const blocks = data.content;
      const label =
        Array.isArray(blocks) && blocks.length === 1 && blocks[0].type === 'text'
          ? blocks[0].text?.trim()
          : undefined;
      // Never render arbitrary model output, including tool calls or injected text.
      return label && Object.prototype.hasOwnProperty.call(SUPPORT_TOPICS, label)
        ? (label as SupportTopic)
        : 'other';
    } catch {
      // Do not log or return upstream bodies, messages, or credential headers.
      throw new ServiceUnavailableException(
        'Support chat is temporarily unavailable. Try again later.',
      );
    }
  }

  private redact(message: string) {
    return message
      .replace(/\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi, '[email]')
      .replace(/(?:\+?92[- ]?|0)3\d{2}[- ]?\d{7}\b/g, '[phone]')
      .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '[reference]')
      .replace(/\bsk-ant-[A-Za-z0-9_-]+/g, '[secret]');
  }
}
