import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { RequestsModule } from '../requests/requests.module';
import { RequestMessagesController } from './controllers/request-messages.controller';
import { MessagingService } from './services/messaging.service';

@Module({
  imports: [RequestsModule, NotificationsModule],
  controllers: [RequestMessagesController],
  providers: [MessagingService],
})
export class MessagingModule {}
