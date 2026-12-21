"use client";
import { editText, type PromptSuggestionsController } from "@weiui/core/ai";
import {
  type ButtonHTMLAttributes,
  createContext,
  type HTMLAttributes,
  type MouseEvent,
  type ReactNode,
  useContext,
} from "react";
import { requireRoot } from "../../../../headless/utils/diagnostics";
import { domProps } from "../../../../headless/utils/dom-props";
import { useOptionalPromptInput } from "../PromptInput/context";
import { type UsePromptSuggestionsOptions, usePromptSuggestions } from "./use-prompt-suggestions";

const PromptSuggestionsContext = createContext<PromptSuggestionsController | null>(null);

export interface PromptSuggestionsProps
  extends UsePromptSuggestionsOptions,
    Omit<HTMLAttributes<HTMLDivElement>, "onSelect"> {
  /** @default a `PromptSuggestion` for each item */
  children?: ReactNode;
}

/**
 * A row of ready-made prompts, each a button and a Tab stop. Inside a `PromptInput`, "fill" writes
 * the chosen one into the textarea (undo takes it back) and focuses it; "send" sends it.
 */
export function PromptSuggestions({
  id,
  items,
  action,
  label,
  onSelect,
  children,
  ...props
}: PromptSuggestionsProps) {
  const controller = usePromptSuggestions({ id, items, action, label, onSelect });
  return (
    <PromptSuggestionsContext.Provider value={controller}>
      <div {...domProps(controller.getRootProps(), props)}>
        {children ??
          controller
            .getItems()
            .map((item, index) => <PromptSuggestion key={item.value} index={index} />)}
      </div>
    </PromptSuggestionsContext.Provider>
  );
}

export interface PromptSuggestionProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** Its place among the items. */
  index: number;
  /** @default the item's label */
  children?: ReactNode;
}

/** One suggestion's button. */
export function PromptSuggestion({ index, children, onClick, ...props }: PromptSuggestionProps) {
  const controller = requireRoot(
    useContext(PromptSuggestionsContext),
    "PromptSuggestions",
    "PromptSuggestion",
  );
  const prompt = useOptionalPromptInput();
  const item = controller.getItems()[index];
  if (item === undefined) return null;
  return (
    <button
      {...domProps(controller.getItemProps(index), {
        ...props,
        onClick: (event: MouseEvent<HTMLButtonElement>) => {
          onClick?.(event);
          if (event.defaultPrevented) return;
          const chosen = controller.select(index);
          if (chosen === undefined || prompt === null) return;
          if (chosen.action === "send") {
            prompt.controller.submit(chosen.item.label);
            return;
          }
          const value = prompt.controller.getValue();
          prompt.applyEdit(editText(value, { start: 0, end: value.length }, chosen.item.label));
          prompt.textareaRef.current?.focus();
        },
      })}
    >
      {children ?? item.label}
    </button>
  );
}
