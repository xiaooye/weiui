// Generated from packages/core/src/blueprint/components/select.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated b12c0d4846979415
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface SelectProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "value"
    | "defaultValue"
    | "open"
    | "loop"
    | "name"
    | "required"
    | "form"
    | "disabled"
    | "onValueChange"
    | "onOpenChange"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported.
   * `bind:open`.
   */
  open?: boolean;
  /** Whether the arrow keys wrap from the last item to the first and back. */
  loop?: boolean;
  /** The name the value is submitted under with a form: a hidden input carries it. */
  name?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /** The ID of the form the value is submitted with, when not the one it is in. */
  form?: string;
  disabled?: boolean;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content. */
  children?: Snippet<[{ value: string; open: boolean }]>;
}

export interface SelectTriggerProps
  extends Omit<SvelteHTMLElements["button"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** What the trigger reads: the chosen option's label, or the placeholder. */
export interface SelectValueProps
  extends Omit<SvelteHTMLElements["span"], "children" | "placeholder"> {
  /** What the trigger reads while nothing is chosen. Default: the strings table's. */
  placeholder?: string;
}

export interface SelectContentProps
  extends Omit<SvelteHTMLElements["div"], "children" | "onInteractOutside" | "child"> {
  /**
   * Called when a press lands outside the list and its trigger. Call `event.preventDefault()` to
   * keep it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface SelectItemProps
  extends Omit<SvelteHTMLElements["div"], "children" | "value" | "disabled" | "child"> {
  /** The option's value. */
  value: string;
  /** Out of reach: the arrows pass over it, and a click chooses nothing. */
  disabled?: boolean;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
