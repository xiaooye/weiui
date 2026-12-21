// Generated from packages/core/src/blueprint/components/ai/prompt-suggestions.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated a28d467a7dc35477
import type { CollectionItem } from "@weiui/core";
import type { PromptSuggestionAction } from "@weiui/core/ai";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** A named group; by default a PromptSuggestion for each item. */
export interface PromptSuggestionsProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "id" | "items" | "action" | "label" | "onSelect"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  items: readonly CollectionItem[];
  action?: PromptSuggestionAction;
  /** The group's accessible name. */
  label?: string;
  onSelect?: (item: CollectionItem, action: PromptSuggestionAction) => void;
  /** The content. */
  children?: Snippet;
}

/** One suggestion's button; its label by default. */
export interface PromptSuggestionProps
  extends Omit<SvelteHTMLElements["button"], "children" | "index"> {
  /** Its place among the items. */
  index: number;
  /** The content. */
  children?: Snippet;
}
