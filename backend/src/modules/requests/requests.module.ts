import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { AppointmentReminderService } from './services/appointment-reminder.service';
import { RequestAssignmentController } from './controllers/request-assignment.controller';
import { RequestAttachmentsController } from './controllers/request-attachments.controller';
import { RequestLifecycleController } from './controllers/request-lifecycle.controller';
import { RequestsController } from './controllers/requests.controller';
import { RequestAccessService } from './services/request-access.service';
import { RequestAssignmentService } from './services/request-assignment.service';
import { RequestAttachmentsService } from './services/request-attachments.service';
import { RequestCreationService } from './services/request-creation.service';
import { RequestLifecycleService } from './services/request-lifecycle.service';
import { RequestQueryService } from './services/request-query.service';
import { RequestResponseService } from './services/request-response.service';
import { RequestStatusService } from './services/request-status.service';

@Module({
  imports: [NotificationsModule],
  controllers: [
    RequestsController,
    RequestLifecycleController,
    RequestAssignmentController,
    RequestAttachmentsController,
  ],
  providers: [
    AppointmentReminderService,
    RequestAccessService,
    RequestStatusService,
    RequestAssignmentService,
    RequestCreationService,
    RequestQueryService,
    RequestResponseService,
    RequestLifecycleService,
    RequestAttachmentsService,
  ],
  exports: [RequestAccessService, RequestStatusService],
})
export class RequestsModule {}
