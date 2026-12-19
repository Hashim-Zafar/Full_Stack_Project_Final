import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { RequestsModule } from '../requests/requests.module';
import { QuotationsController } from './controllers/quotations.controller';
import { RequestQuotationsController } from './controllers/request-quotations.controller';
import { QuotationDecisionService } from './services/quotation-decision.service';
import { QuotationReaderService } from './services/quotation-reader.service';
import { QuotationSubmissionService } from './services/quotation-submission.service';

@Module({
  imports: [RequestsModule, NotificationsModule],
  controllers: [RequestQuotationsController, QuotationsController],
  providers: [QuotationReaderService, QuotationSubmissionService, QuotationDecisionService],
})
export class QuotationsModule {}
