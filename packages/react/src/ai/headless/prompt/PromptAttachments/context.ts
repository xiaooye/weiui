import type { PromptAttachment, PromptAttachmentsController } from "@weiui/core/ai";
import { createContext, useContext } from "react";
import { requireRoot } from "../../../../headless/utils/diagnostics";

/** A new object on every render of `PromptAttachments`, so every part reads the controller afresh. */
export interface PromptAttachmentsContextValue {
  controller: PromptAttachmentsController;
  /**
   * Once the element of `goneId` has left the page with focus on it (a retry button, as the upload
   * starts again), focuses the element of `targetId` instead of leaving focus on the page.
   */
  focusWhenGone(goneId: string, targetId: string): void;
}

export const PromptAttachmentsContext = createContext<PromptAttachmentsContextValue | null>(null);

/** The nearest `PromptAttachments`, or `null`: a `PromptInput` works with and without one. */
export function useOptionalPromptAttachments(): PromptAttachmentsContextValue | null {
  return useContext(PromptAttachmentsContext);
}

export function usePromptAttachmentsContext(part: string): PromptAttachmentsContextValue {
  return requireRoot(useContext(PromptAttachmentsContext), "PromptAttachments", part);
}

export const PromptAttachmentItemContext = createContext<PromptAttachment | null>(null);

export function usePromptAttachmentItem(part: string): PromptAttachment {
  return requireRoot(useContext(PromptAttachmentItemContext), "PromptAttachment", part);
}
