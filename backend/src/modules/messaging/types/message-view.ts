export interface MessageView {
  id: string;
  requestId: string;
  senderId: string;
  senderName: string | null;
  content: string;
  createdAt: Date;
}
