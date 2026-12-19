import {
  ConflictException,
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { DataSource, QueryFailedError } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { ProviderProfile, User } from '../../database/entities';
import { AccountStatus, UserRole } from '../../common/enums';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';

@Injectable()
export class AuthService {
  constructor(
    private readonly db: DataSource,
    private readonly jwt: JwtService,
  ) {}

  async register(dto: RegisterDto) {
    if (Buffer.byteLength(dto.password) > 72)
      throw new BadRequestException('Password exceeds 72 bytes');
    const passwordHash = await bcrypt.hash(dto.password, 12);
    try {
      const user = await this.db.transaction(async (manager) => {
        const saved = await manager.save(User, {
          email: dto.email.trim().toLowerCase(),
          name: dto.name.trim(),
          phone: dto.phone ?? null,
          role: dto.role,
          passwordHash,
          accountStatus: AccountStatus.ACTIVE,
        });
        if (saved.role === UserRole.PROVIDER) {
          await manager.save(ProviderProfile, { userId: saved.id });
        }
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
