import type { MessageController } from "@weiui/core/ai";
import { createContext, useContext } from "react";
import { requireRoot } from "../../../../headless/utils/diagnostics";

/** A new object on every render of the message, so every part renders again with it. */
export interface MessageContextValue {
  controller: MessageController;
  /** Whether this message arrived live; settled once its layout effects have run. */
  arrived: { readonly current: boolean };
}

export const MessageContext = createContext<MessageContextValue | null>(null);

export function useMessageContext(part: string): MessageContextValue {
  return requireRoot(useContext(MessageContext), "Message", part);
}

/** The message around a component, or `null`: how StreamingText learns it arrived live. */
export function useOptionalMessageContext(): MessageContextValue | null {
  return useContext(MessageContext);
}
