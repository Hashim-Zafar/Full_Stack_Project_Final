import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';

/** Process-local abuse protection for the classroom deployment. */
@Injectable()
export class AuthRateGuard implements CanActivate {
  private readonly buckets = new Map<string, { count: number; until: number }>();

  canActivate(context: ExecutionContext) {
    const req = context.switchToHttp().getRequest<Request>();
    const registration = context.getHandler().name === 'register';
    const ip = req.ip ?? req.socket.remoteAddress ?? 'unknown';
    const key = (registration ? 'register:' : 'login:') + ip;
    const now = Date.now();
    for (const [id, entry] of this.buckets) if (entry.until <= now) this.buckets.delete(id);
    const limit = registration ? 10 : 30;
    const duration = (registration ? 15 : 5) * 60000;
    const entry = this.buckets.get(key) ?? { count: 0, until: now + duration };
    if ((!this.buckets.has(key) && this.buckets.size >= 10000) || entry.count >= limit)
      throw new HttpException(
        'Too many authentication attempts; try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    entry.count++;
    this.buckets.set(key, entry);
    return true;
  }
}
