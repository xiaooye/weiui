// Generated from packages/core/src/blueprint/components/combobox.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 39f885e055e1dd37
import type { ListboxFilter } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface ComboboxProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "inputValue"
    | "defaultInputValue"
    | "filter"
    | "openOnFocus"
    | "autoHighlight"
    | "disabled"
    | "id"
    | "value"
    | "defaultValue"
    | "open"
    | "loop"
    | "name"
    | "required"
    | "form"
    | "onInputValueChange"
    | "onValueChange"
    | "onOpenChange"
  > {
  /**
   * The owner's inputValue, while it holds one: shown as given, and changes are only reported.
   * `bind:inputValue`.
   */
  inputValue?: string;
  /** The text at first. While absent, the label of the item chosen at first, if any. */
  defaultInputValue?: string;
  /**
   * The filter that narrows the items to those the text asks for, read each time it is needed
   * (`labelContains` is the usual one). While there is none, every item is shown.
   */
  filter?: ListboxFilter;
  /** Open as the input takes focus. */
  openOnFocus?: boolean;
  /**
   * As the text changes, highlight the first item it leaves, so that Enter takes the best match.
   * While the list is empty, its first place stays highlighted for the items still to come.
   * Without it, typing leaves nothing highlighted.
   */
  autoHighlight?: boolean;
  /** Disables the whole control: the input, and every key and press. */
  disabled?: boolean;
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
  /** Called with the inputValue an interaction asks for. */
  onInputValueChange?: (inputValue: string) => void;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content. */
  children?: Snippet<[{ value: string; inputValue: string; open: boolean }]>;
}

export interface ComboboxInputProps extends Omit<SvelteHTMLElements["input"], "children"> {}

export interface ComboboxContentProps
  extends Omit<SvelteHTMLElements["div"], "children" | "onInteractOutside" | "child"> {
  /**
   * Called when a press lands outside the list and its field. Call `event.preventDefault()` to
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

export interface ComboboxItemProps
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

/** What the list shows while no option is left in it. */
export interface ComboboxEmptyProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
