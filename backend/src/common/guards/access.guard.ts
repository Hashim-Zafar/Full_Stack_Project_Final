import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import { DataSource } from 'typeorm';
import { User } from '../../database/entities';
import { AccountStatus, UserRole } from '../enums';
import { AuthenticatedUser } from '../interfaces/authenticated-user';
import { IS_PUBLIC } from '../decorators/public.decorator';
import { ROLES_KEY } from '../decorators/roles.decorator';

@Injectable()
export class AccessGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly jwt: JwtService,
    private readonly db: DataSource,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<boolean>(IS_PUBLIC, targets)) return true;
    const req = context
      .switchToHttp()
      .getRequest<{ headers: { authorization?: string }; user?: AuthenticatedUser }>();
    const parts = req.headers.authorization?.trim().split(/\s+/) ?? [];
    const [scheme, token] = parts;
    if (parts.length !== 2 || scheme?.toLowerCase() !== 'bearer' || !token)
      throw new UnauthorizedException('Bearer token required');
    let identity: { sub: string };
    try {
      identity = await this.jwt.verifyAsync<{ sub: string }>(token);
    } catch {
      throw new UnauthorizedException('Invalid or expired token');
    }
    if (
      typeof identity.sub !== 'string' ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(identity.sub)
    )
      throw new UnauthorizedException();
    const user = await this.db.getRepository(User).findOneBy({ id: identity.sub });
    if (!user || user.accountStatus !== AccountStatus.ACTIVE)
      throw new UnauthorizedException('Account unavailable');
    const roles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, targets);
    if (roles && !roles.includes(user.role)) throw new ForbiddenException('Role not permitted');
    req.user = { id: user.id, role: user.role };
    return true;
  }
}
