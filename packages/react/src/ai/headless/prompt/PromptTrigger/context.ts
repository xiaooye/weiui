import type { CaretMeasure, PromptEdit, PromptTriggerController } from "@weiui/core/ai";
import { createContext, useContext } from "react";
import { requireRoot } from "../../../../headless/utils/diagnostics";

/** What `PromptTrigger` shares with the prompt inside it and with its popup. */
export interface PromptTriggerContextValue {
  controller: PromptTriggerController;
  /** Where the caret is: `caretRect` unless the owner measures it otherwise. */
  measureCaret: CaretMeasure;
  /** Set by the prompt's textarea: how a chosen item is written into it. */
  writer: { current: ((edit: PromptEdit) => void) | undefined };
}

export const PromptTriggerContext = createContext<PromptTriggerContextValue | null>(null);

/** The nearest `PromptTrigger`, or `null`: a `PromptInput` works with and without one. */
export function useOptionalPromptTrigger(): PromptTriggerContextValue | null {
  return useContext(PromptTriggerContext);
}

export function usePromptTriggerContext(part: string): PromptTriggerContextValue {
  return requireRoot(useContext(PromptTriggerContext), "PromptTrigger", part);
}
