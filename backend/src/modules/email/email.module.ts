import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { EmailLogController } from './controllers/email-log.controller';
import { EmailLogService } from './services/email-log.service';
import { EmailOutboxService } from './services/email-outbox.service';
import { EmailWorker } from './services/email-worker.service';
import { ResendTransport } from './services/resend-transport.service';
@Module({
  imports: [AuditModule],
  controllers: [EmailLogController],
  providers: [EmailLogService, EmailOutboxService, EmailWorker, ResendTransport],
  exports: [EmailOutboxService],
})
export class EmailModule {}
