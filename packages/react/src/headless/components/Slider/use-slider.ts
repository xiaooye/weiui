import { createSliderController, type SliderController } from "@weiui/core";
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
  /** The thumbs' values at first, one per thumb, when the slider holds them itself. */
  defaultValue?: readonly number[];
  /** The thumbs' values, when the owner holds them. */
  value?: readonly number[];
  /** Called with all the thumbs' values, low to high, whenever a thumb is moved. */
  onValueChange?: (value: number[]) => void;
  disabled?: boolean;
  /** @default "horizontal" */
  orientation?: "horizontal" | "vertical";
  /** Names the slider; a slider of two thumbs names them its minimum and maximum. */
  label?: string;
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
  useOwnerHeldDiagnostics("Slider", options, [["value", "onValueChange"]]);
  const [controller] = useCoreController(() =>
    createSliderController({
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      min: () => latest.current.min ?? 0,
      max: () => latest.current.max ?? 100,
      step: () => latest.current.step ?? 1,
      value: () => latest.current.value,
      onValueChange: (next) => latest.current.onValueChange?.([...next]),
      disabled: () => latest.current.disabled ?? false,
      orientation: () => latest.current.orientation ?? "horizontal",
      label: () => latest.current.label,
      formatValueText: (value) => latest.current.formatValueText?.(value),
      measure: measureElement,
      direction: readDirection,
    }),
  );
  return controller;
}
