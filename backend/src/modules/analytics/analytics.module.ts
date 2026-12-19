import { Module } from '@nestjs/common';
import { RequestsModule } from '../requests/requests.module';
import { AnalyticsController } from './controllers/analytics.controller';
import { AdminTransactionAnalyticsService } from './services/admin-transaction-analytics.service';
import { ProviderAnalyticsService } from './services/provider-analytics.service';

@Module({
  imports: [RequestsModule],
  controllers: [AnalyticsController],
  providers: [ProviderAnalyticsService, AdminTransactionAnalyticsService],
})
export class AnalyticsModule {}
