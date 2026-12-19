import { NotificationType } from '../enums/notification-type.enum';

export interface NotificationInput {
  userId: string;
  requestId?: string | null;
  type: NotificationType;
  message: string;
}
