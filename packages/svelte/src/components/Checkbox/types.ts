// Generated from packages/core/src/blueprint/components/checkbox.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated b22f89b404e32ddf
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface CheckboxProps
  extends Omit<
    SvelteHTMLElements["input"],
    | "children"
    | "id"
    | "checked"
    | "defaultChecked"
    | "defaultIndeterminate"
    | "indeterminate"
    | "disabled"
    | "label"
    | "wrap"
    | "invalid"
    | "description"
    | "error"
    | "size"
    | "color"
    | "onCheckedChange"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The owner's checked, while it holds one: shown as given, and changes are only reported.
   * `bind:checked`.
   */
  checked?: boolean;
  /** The checked at first, while it holds its own state. */
  defaultChecked?: boolean;
  /** A checkbox's mixed state at first, while the controller holds it. */
  defaultIndeterminate?: boolean;
  /**
   * The owner's mixed state, for an owner that holds it. A toggle leaves the mixed state for
   * "checked", and reports that through `onCheckedChange`: clearing it is then the owner's to do.
   * A switch has no mixed state, and ignores this.
   */
  indeterminate?: boolean;
  /** Without a say, its field's. */
  disabled?: boolean;
  /** The visible label; the default slot can stand in for it. */
  label?: string;
  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
   * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
   */
  wrap?: "anywhere" | "pre-wrap";
  /** Marks the checkbox invalid. Without it, its Field's error state, else its own `error`. */
  invalid?: boolean;
  /**
   * Text under the label that describes the checkbox; the `description` slot can stand in for it.
   * A snippet can stand in for the text.
   */
  description?: string | Snippet;
  /** Marks the checkbox invalid; a message is shown under the label and describes the checkbox. */
  error?: boolean | string;
  /** @remarks Size of the checkbox indicator. */
  size?: "sm" | "md" | "lg";
  /** @remarks Semantic color of the checked indicator. */
  color?: "primary" | "success" | "warning" | "destructive";
  /** Called with the checked an interaction asks for. */
  onCheckedChange?: (checked: boolean) => void;
  /** The content. */
  children?: Snippet<[{ checked: boolean; indeterminate: boolean }]>;
}
