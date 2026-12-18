import {
  type ColorPickerController,
  type ColorPickerFormat,
  createColorPickerController,
} from "@weiui/core";
import { useEffect } from "react";
import { useLocalizedOptions } from "../../../provider/WeiUIProvider";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useId } from "../../hooks/use-id";
import { measureElement } from "../../utils/page";

export interface UseColorPickerOptions {
  /** The root's ID. Generated when absent. */
  id?: string;
  /** The color, when the owner holds it. */
  value?: string;
  /** The color at first, when the picker holds it itself. @default "#000000" */
  defaultValue?: string;
  /** Called with the color a change asks for. */
  onValueChange?: (color: string) => void;
  disabled?: boolean;
  /** The picker's accessible name. */
  label?: string;
  /** Whether there is an alpha slider. */
  showAlpha?: boolean;
  /** The opacity at first, 0–1. @default 1 */
  defaultAlpha?: number;
  /** The output format, when the owner holds it. */
  format?: ColorPickerFormat;
  onFormatChange?: (format: ColorPickerFormat) => void;
  /** The swatches' colors, in order: the swatch list is then one tab stop with arrow keys. */
  swatches?: readonly string[];
}

/**
 * Core's color picker, bound to the calling component: the component renders again when the
 * picker changes, and the controller always reads the options of the latest render.
 */
export function useColorPicker(options: UseColorPickerOptions): ColorPickerController {
  const generatedId = useId("color-picker");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("ColorPicker", options, [["value", "onValueChange"]]);
  const text = useLocalizedOptions("colorPicker");
  const [controller] = useCoreController(() =>
    createColorPickerController({
      ...text,
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      defaultAlpha: options.defaultAlpha,
      value: () => latest.current.value,
      onValueChange: (color) => latest.current.onValueChange?.(color),
      disabled: () => latest.current.disabled ?? false,
      label: () => latest.current.label,
      showAlpha: () => latest.current.showAlpha ?? false,
      format: () => latest.current.format,
      onFormatChange: (format) => latest.current.onFormatChange?.(format),
      measure: measureElement,
      swatches: () => latest.current.swatches,
    }),
  );
  // The live region's timer lives no longer than the picker on the page.
  useEffect(() => () => controller.dispose(), [controller]);
  return controller;
}
