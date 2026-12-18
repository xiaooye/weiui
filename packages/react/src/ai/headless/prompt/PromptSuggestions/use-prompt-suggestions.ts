import type { CollectionItem } from "@weiui/core";
import {
  createPromptSuggestionsController,
  type PromptInputController,
  type PromptSuggestionAction,
  type PromptSuggestionsController,
} from "@weiui/core/ai";
import { useCoreController, useLatest } from "../../../../headless/hooks/use-core-controller";
import { useId } from "../../../../headless/hooks/use-id";
import { usePromptAiOptions } from "../shared";

export interface UsePromptSuggestionsOptions {
  /** The base of the parts' IDs. Generated when absent. */
  id?: string;
  items: readonly CollectionItem[];
  /** `"fill"` writes the suggestion into the prompt and focuses it; `"send"` sends it. @default "fill" */
  action?: PromptSuggestionAction;
  /** The group's accessible name. @default "Suggestions" */
  label?: string;
  /** A suggestion was chosen, and what is done with it. */
  onSelect?: (item: CollectionItem, action: PromptSuggestionAction) => void;
  /**
   * The prompt the suggestions sit in: a press then carries the choice out itself ("fill" writes it
   * into the prompt's textarea and focuses it, "send" sends it). Given at all (even as
   * `undefined`, outside a prompt), Core handles each press; left out, the caller does.
   */
  prompt?: PromptInputController | undefined;
}

/** Core's prompt suggestions, bound to the calling component. */
export function usePromptSuggestions(
  options: UsePromptSuggestionsOptions,
): PromptSuggestionsController {
  const generatedId = useId("prompt-suggestions");
  const ai = usePromptAiOptions();
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createPromptSuggestionsController({
      ...ai,
      id: options.id ?? generatedId,
      items: () => latest.current.items,
      action: () => latest.current.action ?? "fill",
      label: () => latest.current.label,
      onSelect: (item, action) => latest.current.onSelect?.(item, action),
      prompt: "prompt" in options ? () => latest.current.prompt : undefined,
    }),
  );
  return controller;
}
