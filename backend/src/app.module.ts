import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseOptions } from './database/database-options';
import { AuthModule } from './auth/auth.module';
import { MarketplaceModule } from './modules/marketplace/marketplace.module';
import { WorkflowModule } from './modules/workflow/workflow.module';
import { HealthController } from './health.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    TypeOrmModule.forRootAsync({ useFactory: databaseOptions }),
    AuthModule,
    MarketplaceModule,
    WorkflowModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
