// Generated from packages/core/src/blueprint/components/switch.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 7c9fff53237f233e
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface SwitchProps
  extends Omit<
    SvelteHTMLElements["input"],
    | "children"
    | "id"
    | "checked"
    | "defaultChecked"
    | "disabled"
    | "invalid"
    | "label"
    | "wrap"
    | "size"
    | "onCheckedChange"
    | "onLabel"
    | "offLabel"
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
  /** Without a say, its field's. */
  disabled?: boolean;
  /** Marks the control invalid (`aria-invalid`, `data-invalid`). Without a verdict, its field's. */
  invalid?: boolean;
  /** The visible label; the default slot can stand in for it. */
  label?: string;
  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
   * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
   */
  wrap?: "anywhere" | "pre-wrap";
  /** @remarks Size of the switch track and thumb. */
  size?: "sm" | "md" | "lg";
  /** Called with the checked an interaction asks for. */
  onCheckedChange?: (checked: boolean) => void;
  /** The content of its onLabel slot. */
  onLabel?: Snippet;
  /** The content of its offLabel slot. */
  offLabel?: Snippet;
  /** The content. */
  children?: Snippet<[{ checked: boolean }]>;
}
