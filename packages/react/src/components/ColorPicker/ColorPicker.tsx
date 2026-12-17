"use client";
import { COLOR_PICKER_FORMATS } from "@weiui/core";
import { forwardRef } from "react";
import { useColorPicker } from "../../headless/components/ColorPicker/use-color-picker";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

export type ColorFormat = "hex" | "rgb" | "hsl" | "oklch";

export interface ColorPickerProps {
  /** Controlled color value. Pair with onValueChange. */
  value?: string;
  /** Initial color for uncontrolled mode. */
  defaultValue?: string;
  /** Called when the selected color changes. */
  onValueChange?: (color: string) => void;
  /** Predefined color swatches shown below the gradient picker. */
  swatches?: string[];
  /** Disables interaction and applies the disabled styling. */
  disabled?: boolean;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
  /** Accessible label for the color picker. */
  label?: string;
  /** Adds an alpha slider and composes `rgba()` output when changed. */
  showAlpha?: boolean;
  /** Default alpha (0-1). */
  defaultAlpha?: number;
  /** Renders a segmented control to switch between hex / rgb / hsl / oklch. */
  showFormatToggle?: boolean;
  /** Controlled format. */
  format?: ColorFormat;
  /** Fires when the user changes the output format. */
  onFormatChange?: (format: ColorFormat) => void;
  /** Visual variant. `inline` renders the full picker in place (no popover wrapper). */
  variant?: "popover" | "inline";
}

export const ColorPicker = forwardRef<HTMLDivElement, ColorPickerProps>(
  (
    {
      value,
      defaultValue = "#000000",
      onValueChange,
      swatches = [],
      disabled,
      className,
      label,
      showAlpha,
      defaultAlpha = 1,
      showFormatToggle,
      format,
      onFormatChange,
      variant = "popover",
    },
    ref,
  ) => {
    const controller = useColorPicker({
      value,
      defaultValue,
      onValueChange,
      disabled,
      label,
      showAlpha,
      defaultAlpha,
      format,
      onFormatChange,
    });

    return (
      <div
        ref={ref}
        {...domProps(controller.getRootProps())}
        className={cn(
          "wui-color-picker",
          variant === "inline" && "wui-color-picker--inline",
          className,
        )}
      >
        <div
          {...domProps(controller.getPreviewProps())}
          className={cn(
            "wui-color-picker__preview",
            showAlpha && "wui-color-picker__preview--checker",
          )}
        />
        <div {...domProps(controller.getAreaProps())} className="wui-color-picker__sv">
          {controller.getHsv() && (
            <div
              {...domProps(controller.getAreaThumbProps())}
              className="wui-color-picker__sv-thumb"
            />
          )}
        </div>
        <input {...domProps(controller.getHueProps())} className="wui-color-picker__hue" />
        {showAlpha && (
          <input {...domProps(controller.getAlphaProps())} className="wui-color-picker__alpha" />
        )}
        {showFormatToggle && (
          <div {...domProps(controller.getFormatGroupProps())} className="wui-color-picker__format">
            {COLOR_PICKER_FORMATS.map((f) => (
              <button
                key={f}
                {...domProps(controller.getFormatProps(f))}
                className="wui-color-picker__format-btn"
              >
                {f.toUpperCase()}
              </button>
            ))}
          </div>
        )}
        <input {...domProps(controller.getInputProps())} className="wui-color-picker__input" />
        <div {...domProps(controller.getLiveRegionProps())}>
          {controller.getState().announcement}
        </div>
        {swatches.length > 0 && (
          <div
            {...domProps(controller.getSwatchGroupProps())}
            className="wui-color-picker__swatches"
          >
            {swatches.map((color) => (
              <button
                key={color}
                {...domProps(controller.getSwatchProps(color))}
                className="wui-color-picker__swatch"
              />
            ))}
          </div>
        )}
      </div>
    );
  },
);
ColorPicker.displayName = "ColorPicker";
