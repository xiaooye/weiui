// Generated from packages/core/src/blueprint/components/slider.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 0f356291085e36da
import type { SliderOrientation, SliderSegment, SliderValue, SliderVariant } from "@weiui/core";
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
    | "origin"
    | "value"
    | "defaultValue"
    | "disabled"
    | "readOnly"
    | "orientation"
    | "variant"
    | "buffered"
    | "marks"
    | "rate"
    | "trackKey"
    | "formatValueText"
    | "formatHint"
    | "mediaTime"
    | "lineWidth"
    | "handleSize"
    | "label"
    | "showTooltip"
    | "name"
    | "form"
    | "handle"
    | "onValueChange"
    | "onValueCommit"
    | "hint"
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
   * Where the fill of a slider with one thumb begins, for a value that goes both ways: more, or
   * less, than usual.
   */
  origin?: number;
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
  /**
   * The value is only shown: no pointer moves it, and Tab passes it by. A `line` is then a
   * progress bar to assistive technology.
   */
  readOnly?: boolean;
  orientation?: SliderOrientation;
  /**
   * `track`: a track with a thumb for each value. `line`: a thin line, always horizontal, that
   * takes only its own height in the layout (where a song is, a volume). It is pressed and
   * dragged in the room around it; an arrow key moves it by 5, or by a tenth of its length where
   * that is less, and a Page key by a tenth.
   */
  variant?: SliderVariant;
  /** On a line, how far what it plays has arrived: drawn between the line and its value. */
  buffered?: number;
  /**
   * Where the segments of a line begin, in any order: it is cut there. The name of the segment
   * under the pointer shows above the line, and a screen reader hears it after the value.
   */
  marks?: readonly SliderSegment[];
  /**
   * How much the value of a line grows each second by itself, so that a player says where it is
   * only as it starts, stops or jumps. While it is given (`0`: it stands still), the line goes on
   * from `value`, or from where a person puts it, and is back at `value` when that, `min` or
   * `max` changes: with a new length, give the place anew. Where it has come to is not reported.
   * For a line of one number.
   */
  rate?: number;
  /**
   * What goes along the line, for a line with a `rate`: something else begins at `value`, though
   * that and its length are what they were.
   */
  trackKey?: string | number;
  /** The words for a value, for `aria-valuetext` and the tooltip; none leaves the number alone. */
  formatValueText?: (value: number) => string;
  /** The words for the value under the pointer over a line. */
  formatHint?: (value: number) => string;
  /** 在定位容器或 Image 图层底部叠放单值 line 滑块。传入时间格式化函数，指向、拖动或键盘聚焦时显示当前位置和总时长。读屏文字由 formatValueText 指定。 */
  mediaTime?: (value: number) => string;
  /** How thick a line is: pixels, or a CSS length. Default: 2 pixels, 4 for a finger. */
  lineWidth?: string | number;
  /**
   * How large the dot at a line's value is: pixels, or a CSS length. Default: 8 pixels, 12 for a
   * finger.
   */
  handleSize?: string | number;
  /**
   * Names the slider; a slider of two thumbs names them its minimum and maximum. Without it, the
   * `aria-label` written on the slider.
   */
  label?: string;
  /**
   * Shows the value above a thumb while it is focused or dragged; on a line, the value under the
   * pointer, above it.
   */
  showTooltip?: boolean;
  /**
   * The name the values are submitted under with a form, joined with commas: a hidden input
   * carries them.
   */
  name?: string;
  /** The ID of the form the values are submitted with, when not the one it sits in. */
  form?: string;
  /**
   * @remarks The dot at a line's value: `always` there, there on `hover` (and while it is
   * dragged, or has the keyboard's focus), or `none`.
   */
  handle?: "always" | "hover" | "none";
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: SliderValue) => void;
  onValueCommit?: (value: SliderValue) => void;
  /** The content. */
  children?: Snippet;
  /** The content of its hint slot. */
  hint?: Snippet<[{ value: number; label: string | undefined }]>;
}

/** A mark on the track at `value`; its content, if any, is its label. */
export interface SliderMarkProps extends Omit<SvelteHTMLElements["div"], "children" | "value"> {
  /** Where on the track it stands. */
  value: number;
  /** The content. */
  children?: Snippet;
}
