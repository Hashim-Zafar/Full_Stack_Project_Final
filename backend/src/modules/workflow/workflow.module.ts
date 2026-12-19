import { Module } from '@nestjs/common';
import { AnalyticsModule } from '../analytics/analytics.module';
import { DisputesModule } from '../disputes/disputes.module';
import { MessagingModule } from '../messaging/messaging.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { PaymentsModule } from '../payments/payments.module';
import { QuotationsModule } from '../quotations/quotations.module';
import { RequestsModule } from '../requests/requests.module';
import { ReviewsModule } from '../reviews/reviews.module';

// Claude owns this composition root and imports its transaction modules here.
@Module({
  imports: [
    NotificationsModule,
    RequestsModule,
    QuotationsModule,
    PaymentsModule,
    MessagingModule,
    ReviewsModule,
    DisputesModule,
    AnalyticsModule,
  ],
})
export class WorkflowModule {}
