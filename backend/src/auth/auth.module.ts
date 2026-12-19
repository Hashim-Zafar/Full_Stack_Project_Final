import { Global, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { JwtModule } from '@nestjs/jwt';
import { AccessGuard } from '../common/guards/access.guard';
import { AuthController } from './controllers/auth.controller';
import { AuthRateGuard } from './guards/auth-rate.guard';
import { AuthService } from './services/auth.service';

@Global()
@Module({
  imports: [
    JwtModule.registerAsync({
      useFactory: () => {
        const secret = process.env.JWT_SECRET;
        const expiresIn = Number(process.env.JWT_TTL_SECONDS ?? 86400);
        if (
          !secret ||
          secret.length < 32 ||
          secret === 'replace-this-with-a-long-random-local-secret' ||
          !Number.isSafeInteger(expiresIn) ||
          expiresIn <= 0
        )
          throw new Error('Configure JWT_SECRET (32+ characters) and valid JWT_TTL_SECONDS');
        return {
          secret,
          signOptions: { expiresIn, algorithm: 'HS256' as const },
          verifyOptions: { algorithms: ['HS256' as const] },
        };
      },
    }),
  ],
  controllers: [AuthController],
  providers: [AuthService, AuthRateGuard, { provide: APP_GUARD, useClass: AccessGuard }],
  exports: [JwtModule],
})
export class AuthModule {}
