// Generated from packages/core/src/blueprint/components/autocomplete.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 0c90368a8deefb6b
import type { CollectionItem, ListboxFilter } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface AutoCompleteProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "inputValue"
    | "defaultInputValue"
    | "filter"
    | "openOnFocus"
    | "autoHighlight"
    | "allowCustomValue"
    | "disabled"
    | "loading"
    | "id"
    | "value"
    | "defaultValue"
    | "open"
    | "loop"
    | "options"
    | "emptyText"
    | "name"
    | "required"
    | "form"
    | "label"
    | "placeholder"
    | "clearable"
    | "onInteractOutside"
    | "onInputValueChange"
    | "onValueChange"
    | "onOpenChange"
    | "option"
    | "emptyState"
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
  /** Enter, with no item highlighted, takes the text itself as the value. */
  allowCustomValue?: boolean;
  /** Disables the whole control: the input, and every key and press. */
  disabled?: boolean;
  /**
   * While true, the list shows its loading status (`getLoadingProps`) in place of its items, and
   * the keys find no item to highlight.
   */
  loading?: boolean;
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
  /** The options the list offers, as far as the text leaves them. */
  options: readonly CollectionItem[];
  /** What the list says when the text leaves no option. Default: the strings table's. */
  emptyText?: string;
  /** The name the value is submitted under with a form: a hidden input carries it. */
  name?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /** The ID of the form the value is submitted with, when not the one it is in. */
  form?: string;
  /** Names the field (its `aria-label`). */
  label?: string;
  /** What the empty field reads. */
  placeholder?: string;
  /** Offers a button that empties the field while it holds text. */
  clearable?: boolean;
  /**
   * Called when a press lands outside both the list and its field (including the clear button).
   * Call `event.preventDefault()` to keep it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /** Called with the inputValue an interaction asks for. */
  onInputValueChange?: (inputValue: string) => void;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content of its option slot. */
  option?: Snippet<
    [
      {
        option: NonNullable<readonly CollectionItem[]> extends readonly (infer Each)[]
          ? Each
          : unknown;
      },
    ]
  >;
  /** The content of its emptyState slot. */
  emptyState?: Snippet;
}

/**
 * The open list, which the autocomplete renders itself and fills: the listbox of the options the
 * text leaves, and beside it the loading status or what it says when none is left.
 */
export interface AutoCompleteListProps
  extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
