// Generated from packages/core/src/blueprint/components/rating.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated a9416b995e48fc37
import type { RatingItemState } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface RatingProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "max"
    | "value"
    | "defaultValue"
    | "disabled"
    | "readOnly"
    | "allowHalf"
    | "allowClear"
    | "label"
    | "name"
    | "required"
    | "form"
    | "onValueChange"
    | "icon"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** How many stars. */
  max?: number;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: number;
  /** The rating at first, when the control holds it itself. */
  defaultValue?: number;
  disabled?: boolean;
  /** Shown, and not to be changed. */
  readOnly?: boolean;
  /** Half stars: a press on a star's first half, and each arrow key, count half a star. */
  allowHalf?: boolean;
  /** Picking the current rating again clears it to 0. */
  allowClear?: boolean;
  label?: string;
  /** The name the value is submitted under with a form: a hidden input carries it. */
  name?: string;
  /** The form is invalid while no value is chosen. */
  required?: boolean;
  /** The ID of the form the value is submitted with, when not the one it is in. */
  form?: string;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: number) => void;
  /** The content of its icon slot. */
  icon?: Snippet<
    [
      {
        star: NonNullable<readonly number[]> extends readonly (infer Each)[] ? Each : unknown;
        filled: NonNullable<RatingItemState> extends infer Each
          ? Each extends unknown
            ? "filled" extends keyof Each
              ? Each["filled"]
              : undefined
            : never
          : never;
        half: NonNullable<RatingItemState> extends infer Each
          ? Each extends unknown
            ? "half" extends keyof Each
              ? Each["half"]
              : undefined
            : never
          : never;
        hovered: NonNullable<RatingItemState> extends infer Each
          ? Each extends unknown
            ? "hovered" extends keyof Each
              ? Each["hovered"]
              : undefined
            : never
          : never;
      },
    ]
  >;
}
