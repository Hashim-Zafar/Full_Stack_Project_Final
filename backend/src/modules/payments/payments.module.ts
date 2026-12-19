import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { RequestsModule } from '../requests/requests.module';
import { RequestPaymentsController } from './controllers/request-payments.controller';
import { PaymentSettlementService } from './services/payment-settlement.service';

@Module({
  imports: [RequestsModule, NotificationsModule],
  controllers: [RequestPaymentsController],
  providers: [PaymentSettlementService],
})
export class PaymentsModule {}
