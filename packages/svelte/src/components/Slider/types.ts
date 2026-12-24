// Generated from packages/core/src/blueprint/components/slider.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated fa9715f08ed9f9b1
import type { SliderOrientation, SliderValue } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface SliderProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "min"
    | "max"
    | "step"
    | "value"
    | "defaultValue"
    | "disabled"
    | "orientation"
    | "formatValueText"
    | "label"
    | "showTooltip"
    | "name"
    | "form"
    | "onValueChange"
    | "onValueCommit"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /** The lowest value. */
  min?: number;
  /** The highest value. */
  max?: number;
  /** How far an arrow key moves a thumb; a pointer snaps to multiples of it from `min`. */
  step?: number;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
   */
  value?: SliderValue;
  /**
   * The value at first, when the slider holds it itself: a number for one thumb, a list for one
   * thumb per value. Its shape is the shape `onValueChange` reports in.
   */
  defaultValue?: SliderValue;
  disabled?: boolean;
  orientation?: SliderOrientation;
  /** The words for a value, for `aria-valuetext` and the tooltip; none leaves the number alone. */
  formatValueText?: (value: number) => string;
  /**
   * Names the slider; a slider of two thumbs names them its minimum and maximum. Without it, the
   * `aria-label` written on the slider.
   */
  label?: string;
  /** Shows the value above a thumb while it is focused or dragged. */
  showTooltip?: boolean;
  /**
   * The name the values are submitted under with a form, joined with commas: a hidden input
   * carries them.
   */
  name?: string;
  /** The ID of the form the values are submitted with, when not the one it sits in. */
  form?: string;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: SliderValue) => void;
  onValueCommit?: (value: SliderValue) => void;
  /** The content. */
  children?: Snippet;
}

/** A mark on the track at `value`; its content, if any, is its label. */
export interface SliderMarkProps extends Omit<SvelteHTMLElements["div"], "children" | "value"> {
  /** Where on the track it stands. */
  value: number;
  /** The content. */
  children?: Snippet;
}
