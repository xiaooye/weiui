// Generated from packages/core/src/blueprint/components/accordion.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated dac211ee2ed7d968
import type { AccordionType } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface AccordionProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "id" | "type" | "value" | "defaultValue" | "onValueChange" | "child"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** How many items may be open at once. */
  type?: AccordionType;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: readonly string[];
  /** The value at first, while it holds its own state. */
  defaultValue?: readonly string[];
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: readonly string[]) => void;
  /** The content. */
  children?: Snippet<[{ value: readonly string[] }]>;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface AccordionItemProps
  extends Omit<SvelteHTMLElements["div"], "children" | "value" | "disabled" | "open" | "child"> {
  /** The item's value, unique in its accordion. */
  value: string;
  /** Out of reach: its header is disabled, and the arrow keys pass over it. */
  disabled?: boolean;
  /**
   * Opens or closes the item as it is given or changes, as a press on its header would: the
   * accordion's value follows, and its owner hears of it.
   */
  open?: boolean;
  /** The content. */
  children?: Snippet<[{ open: boolean }]>;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface AccordionTriggerProps
  extends Omit<SvelteHTMLElements["button"], "children" | "disabled" | "headingLevel"> {
  /** Overrides the item's own `disabled`. */
  disabled?: boolean;
  /** The level of the heading around the header's button. */
  headingLevel?: 1 | 2 | 3 | 4 | 5 | 6;
  /** The content. */
  children?: Snippet;
}

export interface AccordionContentProps extends Omit<SvelteHTMLElements["div"], "children"> {
  /** The content. */
  children?: Snippet;
}
