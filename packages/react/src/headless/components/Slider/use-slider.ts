import { createSliderController, type SliderController, type SliderValue } from "@weiui/core";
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
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical";
  /** Names the slider; a slider of two thumbs names them its minimum and maximum. */
  label?: string;
  /** The IDs of the elements that name the slider, over `label`. */
  labelledBy?: string;
  /** The IDs of the elements that describe the slider. */
  describedBy?: string;
  /** The words for a value, for `aria-valuetext` and the tooltip. */
  formatValueText?: (value: number) => string;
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
      value: () => latest.current.value,
      // A list is the owner's own copy to keep.
      onValueChange: (next) =>
        latest.current.onValueChange?.(typeof next === "number" ? next : [...next]),
      get onValueCommit() {
        const tell = latest.current.onValueCommit;
        return tell && ((next: SliderValue) => tell(typeof next === "number" ? next : [...next]));
      },
      disabled: () => latest.current.disabled ?? false,
      orientation: () => latest.current.orientation ?? "horizontal",
      label: () => latest.current.label,
      labelledBy: () => latest.current.labelledBy,
      describedBy: () => latest.current.describedBy,
      formatValueText: (value) => latest.current.formatValueText?.(value),
      measure: measureElement,
      direction: readDirection,
    }),
  );
  return controller;
}
