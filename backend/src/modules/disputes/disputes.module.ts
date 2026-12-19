import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { RequestsModule } from '../requests/requests.module';
import { AdminDisputesController } from './controllers/admin-disputes.controller';
import { RequestDisputesController } from './controllers/request-disputes.controller';
import { DisputeAdminService } from './services/dispute-admin.service';
import { DisputeFilingService } from './services/dispute-filing.service';

@Module({
  imports: [RequestsModule, NotificationsModule],
  controllers: [RequestDisputesController, AdminDisputesController],
  providers: [DisputeFilingService, DisputeAdminService],
})
export class DisputesModule {}
