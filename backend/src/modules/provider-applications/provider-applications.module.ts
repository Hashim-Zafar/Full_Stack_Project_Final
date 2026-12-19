import { Module } from '@nestjs/common';
import { UploadsModule } from '../uploads/uploads.module';
import { AuditModule } from '../audit/audit.module';
import { EmailModule } from '../email/email.module';
import { ProviderApplicationController } from './controllers/provider-application.controller';
import { AdminApplicationController } from './controllers/admin-application.controller';
import { ApplicationRateGuard } from './helpers/application-rate.guard';
import { ApplicationSubmitService } from './services/application-submit.service';
import { ApplicationReviewService } from './services/application-review.service';
@Module({
  imports: [UploadsModule, AuditModule, EmailModule],
  controllers: [ProviderApplicationController, AdminApplicationController],
  providers: [ApplicationRateGuard, ApplicationSubmitService, ApplicationReviewService],
})
export class ProviderApplicationsModule {}
