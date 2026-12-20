import { HttpException, HttpStatus, Injectable, ServiceUnavailableException } from '@nestjs/common';
import { AnthropicClassifierService } from './anthropic-classifier.service';
import { supportReply } from '../constants/support-topics';

@Injectable()
export class ChatbotService {
  private readonly users = new Map<string, { count: number; until: number }>();
  private global = { count: 0, until: 0 };
  private pending = 0;

  constructor(private readonly classifier: AnthropicClassifierService) {}

  status() {
    return { enabled: this.classifier.enabled() };
  }

  async reply(userId: string, message: string) {
    if (!this.classifier.enabled())
      throw new ServiceUnavailableException('Haazir support chat is not configured.');
    this.reserve(userId);
    try {
      return supportReply(await this.classifier.classify(message));
    } finally {
      this.pending--;
    }
  }

  /** Bounded process-local limiter for the single-instance classroom deployment. */
  private reserve(userId: string) {
    const now = Date.now();
    for (const [id, entry] of this.users) if (entry.until <= now) this.users.delete(id);
    if (this.global.until <= now) this.global = { count: 0, until: now + 60_000 };
    const user = this.users.get(userId) ?? { count: 0, until: now + 60_000 };
    if (
      user.count >= 10 ||
      this.global.count >= 60 ||
      this.pending >= 4 ||
      (!this.users.has(userId) && this.users.size >= 1000)
    )
      throw new HttpException(
        'Support chat is busy. Try again shortly.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    user.count++;
    this.users.set(userId, user);
    this.global.count++;
    this.pending++;
  }
}
