import {
  ConflictException,
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DataSource, QueryFailedError } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { ProviderApplication, User } from '../../database/entities';
import { AccountStatus, ProviderApplicationStatus, UserRole } from '../../common/enums';
import { RegisterDto } from '../dto/register.dto';
import { lockAccountEmail, normalizeEmail } from '../helpers/email-lock';
import { LoginDto } from '../dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DataSource,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    if (dto.role !== UserRole.CUSTOMER)
      throw new BadRequestException('Providers must submit an application before registering');
    if (Buffer.byteLength(dto.password) > 72)
      throw new BadRequestException('Password exceeds 72 bytes');
    const passwordHash = await bcrypt.hash(dto.password, 12);
    try {
      const user = await this.db.transaction(async (manager) => {
        const email = normalizeEmail(dto.email);
        await lockAccountEmail(manager, email);
        if (
          await manager
            .getRepository(ProviderApplication)
            .existsBy({ email, status: ProviderApplicationStatus.PENDING })
        )
          throw new ConflictException('Account or pending application already exists');
        const saved = await manager.save(User, {
          email,
          name: dto.name.trim(),
          phone: dto.phone ?? null,
          role: dto.role,
          passwordHash,
          accountStatus: AccountStatus.ACTIVE,
        });
        return saved;
      });
      return this.session(user);
    } catch (error) {
      if (
        error instanceof QueryFailedError &&
        (error.driverError as { code?: string }).code === '23505'
      ) {
        throw new ConflictException('Account already exists');
      }
      throw error;
    }
  }

  async login(dto: LoginDto) {
    // bcrypt silently truncates passwords after 72 bytes.
    if (Buffer.byteLength(dto.password) > 72)
      throw new UnauthorizedException('Invalid credentials');
    const user = await this.db
      .getRepository(User)
      .createQueryBuilder('user')
      .addSelect('user.passwordHash')
      .where('user.email = :email', { email: dto.email.trim().toLowerCase() })
      .getOne();
    if (
      !user ||
      user.accountStatus !== AccountStatus.ACTIVE ||
      !(await bcrypt.compare(dto.password, user.passwordHash))
    ) {
      throw new UnauthorizedException('Invalid credentials');
    }
    return this.session(user);
  }

  async me(id: string) {
    const user = await this.db.getRepository(User).findOneByOrFail({ id });
    return this.publicUser(user);
  }

  private publicUser(user: User) {
    return {
      id: user.id,
      email: user.email,
      name: user.name,
      phone: user.phone,
      role: user.role,
      accountStatus: user.accountStatus,
    };
  }

  private async session(user: User) {
    return { accessToken: await this.jwt.signAsync({ sub: user.id }), user: this.publicUser(user) };
  }
}
