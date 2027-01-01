// Generated from packages/core/src/blueprint/components/ai/prompt-suggestions.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated 12514666222adcac
"use client";
import type { CollectionItem } from "@weiui/core";
import type { PromptSuggestionAction, PromptSuggestionsController } from "@weiui/core/ai";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useContext,
} from "react";
import { usePromptSuggestions } from "../../../ai/headless/prompt/PromptSuggestions/use-prompt-suggestions";
import { useAccessibleNameRef } from "../../../headless/hooks/use-diagnostics";
import { requireRoot } from "../../../headless/utils/diagnostics";
import { domProps } from "../../../headless/utils/dom-props";
import { PromptInputContext } from "../PromptInput/PromptInput";

/** What PromptSuggestions gives its parts: a new object each render, so that each reads the controller afresh. */
const PromptSuggestionsContext = /* @__PURE__ */ createContext<{
  readonly controller: PromptSuggestionsController;
} | null>(null);

/** A named group; by default a PromptSuggestion for each item. */
export interface PromptSuggestionsProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    "action" | "children" | "items" | "label" | "onSelect"
  > {
  items: readonly CollectionItem[];
  action?: PromptSuggestionAction;
  /** The group's accessible name. */
  label?: string;
  /** A suggestion was chosen, and what is to be done with it. */
  onSelect?: (item: CollectionItem, action: PromptSuggestionAction) => void;
  /** Custom suggestion controls replacing the default buttons generated from items. */
  children?: ReactNode;
}

/** A named group; by default a PromptSuggestion for each item. */
export const PromptSuggestions = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, PromptSuggestionsProps>(function PromptSuggestions(
    { items, action = "fill", label, onSelect, children, className, ...rest },
    ref,
  ) {
    const promptInput = useContext(PromptInputContext);
    const controller = usePromptSuggestions({
      id: rest.id,
      items,
      action,
      label,
      onSelect:
        onSelect !== undefined
          ? (item: CollectionItem, action: PromptSuggestionAction) => onSelect?.(item, action)
          : undefined,
      prompt: promptInput?.controller,
    });
    return (
      <PromptSuggestionsContext.Provider value={{ controller }}>
        <div
          ref={ref}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={className}
        >
          {children ??
            controller.getItems().map((entry, at) => (
              <Fragment key={entry.value}>
                <PromptSuggestion index={at} />
              </Fragment>
            ))}
        </div>
      </PromptSuggestionsContext.Provider>
    );
  }),
  { displayName: "PromptSuggestions" },
);

/** One suggestion's button; its label by default. */
export interface PromptSuggestionProps
  extends Omit<ComponentPropsWithoutRef<"button">, "children" | "index"> {
  /** Its place among the items. */
  index: number;
  /** One suggestion's button; its label by default. */
  children?: ReactNode;
}

/** One suggestion's button; its label by default. */
export const PromptSuggestion = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLButtonElement, PromptSuggestionProps>(function PromptSuggestion(
    { index, children, className, ...rest },
    ref,
  ) {
    const root = requireRoot(
      useContext(PromptSuggestionsContext),
      "PromptSuggestions",
      "PromptSuggestion",
    );
    const controller = root.controller;
    const nameRef = useAccessibleNameRef<HTMLButtonElement>("PromptSuggestion", false, ref);
    return (
      <button
        ref={nameRef}
        {...domProps<ComponentPropsWithoutRef<"button">>(controller.getItemProps(index), rest)}
        className={className}
      >
        {children ?? controller.getItem(index)?.label}
      </button>
    );
  }),
  { displayName: "PromptSuggestion" },
);
