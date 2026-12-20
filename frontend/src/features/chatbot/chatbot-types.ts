export interface SupportReply {
  topic: string;
  reply: string;
  path?: string;
}
export interface ChatMessage {
  role: "customer" | "assistant";
  text: string;
  path?: string;
}
