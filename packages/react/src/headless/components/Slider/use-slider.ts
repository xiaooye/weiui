import {
  createSliderController,
  type SliderController,
  type SliderSegment,
  type SliderValue,
  type SliderVariant,
} from "@weiui/core";
import { useEffect } from "react";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";
import { measureElement, readDirection } from "../../utils/page";

export interface UseSliderOptions {
  /** Set by a component that checks the owner-held props itself, under the names its consumer uses. */
  diagnostics?: false;
  /** The root's ID. Generated when absent. */
  id?: string;
  /** @default 0 */
  min?: number;
  /** @default 100 */
  max?: number;
  /** @default 1 */
  step?: number;
  /**
   * Where the fill of a slider with one thumb begins, for a value that goes both ways.
   * @default min
   */
  origin?: number;
  /**
   * The value at first, when the slider holds it itself: a number for one thumb, a list for one
   * thumb per value. @default min (one thumb)
   */
  defaultValue?: SliderValue;
  /** The value, when the owner holds it: a number for one thumb, a list for one thumb per value. */
  value?: SliderValue;
  /**
   * Called with the value a move asks for, in the shape the slider was given: a number, or every
   * thumb's value, low to high.
   */
  onValueChange?: (value: number | number[]) => void;
  /**
   * Called with the value a move ended on, in the same shape: once as the pointer lets go, and for
   * each key, when it is not the value the move began with. With it, a dragged thumb shows where
   * the pointer is on its own, whoever holds the value.
   */
  onValueCommit?: (value: number | number[]) => void;
  disabled?: boolean;
  /**
   * The value is only shown: no pointer moves it, and Tab passes it by. A `line` is then a
   * progress bar to assistive technology. @default false
   */
  readOnly?: boolean;
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical";
  /**
   * `track`: a track with a thumb for each value. `line`: a thin line, always horizontal, whose
   * thumb is the whole room around it; its parts are the line, what has arrived, the range and a
   * handle. @default "track"
   */
  variant?: SliderVariant;
  /** On a line, how far what it plays has arrived. */
  buffered?: number;
  /** Where the segments of a line begin, in any order, and their names. */
  marks?: readonly SliderSegment[];
  /**
   * How much the value of a line grows each second by itself (`0`: it stands still), until `value`,
   * `min` or `max` changes. Call `glide(root)` in an effect that follows `getPace()`.
   */
  rate?: number;
  /** What goes along the line, for a line with a `rate`: something else begins at `value`, though that and its length are what they were. */
  trackKey?: string | number;
  /**
   * Whether a line shows something for the value under the pointer (`isHintShown`).
   * @default false
   */
  showHint?: boolean;
  /** Names the slider; a slider of two thumbs names them its minimum and maximum. */
  label?: string;
  /** The IDs of the elements that name the slider, over `label`. */
  labelledBy?: string;
  /** The IDs of the elements that describe the slider. */
  describedBy?: string;
  /** The words for a value, for `aria-valuetext` and the tooltip. */
  formatValueText?: (value: number) => string;
  /** The words for the value under the pointer over a line. @default `formatValueText`'s */
  formatHint?: (value: number) => string;
}

/**
 * Core's slider, bound to the calling component: the component renders again when the slider
 * changes, and the controller always reads the options of the latest render.
 */
export function useSlider(options: UseSliderOptions): SliderController {
  const generatedId = useId("slider");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("Slider", options, [["value", ["onValueChange", "onValueCommit"]]]);
  const text = useLocalizedOptions("slider");
  const [controller] = useCoreController(() =>
    createSliderController({
      ...text,
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      min: () => latest.current.min ?? 0,
      max: () => latest.current.max ?? 100,
      step: () => latest.current.step ?? 1,
      origin: () => latest.current.origin,
      value: () => latest.current.value,
      // A list is the owner's own copy to keep.
      onValueChange: (next) =>
        latest.current.onValueChange?.(typeof next === "number" ? next : [...next]),
      get onValueCommit() {
        const tell = latest.current.onValueCommit;
        return tell && ((next: SliderValue) => tell(typeof next === "number" ? next : [...next]));
      },
      disabled: () => latest.current.disabled ?? false,
      readOnly: () => latest.current.readOnly ?? false,
      orientation: () => latest.current.orientation ?? "horizontal",
      variant: () => latest.current.variant ?? "track",
      buffered: () => latest.current.buffered,
      marks: () => latest.current.marks,
      rate: () => latest.current.rate,
      trackKey: () => latest.current.trackKey,
      showHint: () => latest.current.showHint ?? false,
      label: () => latest.current.label,
      labelledBy: () => latest.current.labelledBy,
      describedBy: () => latest.current.describedBy,
      formatHint: (value) => latest.current.formatHint?.(value),
      formatValueText: (value) => latest.current.formatValueText?.(value),
      measure: measureElement,
      direction: readDirection,
    }),
  );
  useEffect(() => () => controller.halt(), [controller]);
  return controller;
}
