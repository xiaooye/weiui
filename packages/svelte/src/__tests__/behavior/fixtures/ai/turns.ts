import type { MessageRole, MessageStatus } from "@weiui/core/ai";

export interface Turn {
  id: string;
  role: MessageRole;
  text: string;
  status?: MessageStatus;
  error?: { message: string };
}
