import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
/** Local-demo IP limit; use a shared gateway/limiter for multi-instance production. */
@Injectable()
export class ApplicationRateGuard implements CanActivate {
  private readonly buckets = new Map<string, { attempts: number; expires: number }>();
  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<Request>();
    const key = request.ip ?? request.socket.remoteAddress ?? 'unknown';
    const now = Date.now();
    for (const [ip, bucket] of this.buckets) if (bucket.expires <= now) this.buckets.delete(ip);
    if (!this.buckets.has(key) && this.buckets.size >= 10000)
      throw new HttpException('Try again later', HttpStatus.TOO_MANY_REQUESTS);
    const bucket = this.buckets.get(key) ?? { attempts: 0, expires: now + 15 * 60 * 1000 };
    if (bucket.attempts >= 10)
      throw new HttpException(
        'Too many application attempts; try again later',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    bucket.attempts++;
    this.buckets.set(key, bucket);
    return true;
  }
}
