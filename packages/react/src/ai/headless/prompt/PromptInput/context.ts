import type { PromptEdit, PromptInputController } from "@weiui/core/ai";
import { createContext, type RefObject, useContext } from "react";
import { requireRoot } from "../../../../headless/utils/diagnostics";

/** A new object on every render of `PromptInput`, so every part reads the controller afresh. */
export interface PromptInputContextValue {
  controller: PromptInputController;
  textareaRef: RefObject<HTMLTextAreaElement | null>;
  /**
   * Writes an edit into the textarea as the user's own (undo takes it back in one step), else
   * through the controller with the caret placed after it; focus goes to the textarea.
   */
  applyEdit(edit: PromptEdit): void;
}

export const PromptInputContext = createContext<PromptInputContextValue | null>(null);

export function usePromptInputContext(part: string): PromptInputContextValue {
  return requireRoot(useContext(PromptInputContext), "PromptInput", part);
}

/** The nearest `PromptInput`, or `null`. */
export function useOptionalPromptInput(): PromptInputContextValue | null {
  return useContext(PromptInputContext);
}
