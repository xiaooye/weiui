"use client";
import { forwardRef, type HTMLAttributes } from "react";
import { useSlider } from "../../headless/components/Slider/use-slider";
import { useDiagnosticRef, useOwnerHeldDiagnostics } from "../../headless/hooks/use-diagnostics";
import { checkControlLabel } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { FormValue } from "../../headless/utils/form-value";
import { cn } from "../../utils/cn";

type SliderValue = number | [number, number];

export interface SliderMark {
  value: number;
  label?: string;
}

export interface SliderProps
  extends Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> {
  /** Minimum value. @default 0 */
  min?: number;
  /** Maximum value. @default 100 */
  max?: number;
  /** Step increment between values. @default 1 */
  step?: number;
  /** Single-value or range-selection mode. @default "single" */
  mode?: "single" | "range";
  /**
   * Single-mode: a `number`. Range-mode: a `[number, number]` tuple.
   * Use `onChange` for single-mode; use `onRangeChange` for range-mode.
   */
  value?: SliderValue;
  /** Initial value for uncontrolled mode. */
  defaultValue?: SliderValue;
  /** Called in single-mode when the value changes. */
  onChange?: (value: number) => void;
  /** Called in range-mode when either thumb moves. */
  onRangeChange?: (value: [number, number]) => void;
  /** Disables interaction and applies the disabled styling. */
  disabled?: boolean;
  /** Accessible label for the slider. */
  label?: string;
  /** Shows a tooltip with the current value on the active thumb. */
  showTooltip?: boolean;
  /** Formats the tooltip value as a string. */
  formatTooltip?: (value: number) => string;
  /** Layout axis. Defaults to `horizontal`. */
  orientation?: "horizontal" | "vertical";
  /** Discrete tick marks rendered along the track. */
  marks?: SliderMark[];
  /** Form field name. Renders a hidden input so the value submits with a <form>. */
  name?: string;
  /** The ID of the form the value is submitted with, when not the one it sits in. */
  form?: string;
}

/** The thumbs' values, as Core counts them: one, or two for a range. */
const toValues = (value: SliderValue): readonly number[] =>
  typeof value === "number" ? [value] : value;

export const Slider = forwardRef<HTMLDivElement, SliderProps>(
  (
    {
      min = 0,
      max = 100,
      step = 1,
      mode = "single",
      value,
      defaultValue,
      onChange,
      onRangeChange,
      disabled,
      label,
      showTooltip = false,
      formatTooltip,
      orientation = "horizontal",
      marks,
      name,
      form,
      className,
      ...props
    },
    ref,
  ) => {
    useOwnerHeldDiagnostics("Slider", { value, onChange, onRangeChange, disabled }, [
      ["value", ["onChange", "onRangeChange"]],
    ]);
    const controller = useSlider({
      diagnostics: false,
      id: props.id,
      min,
      max,
      step,
      defaultValue: toValues(defaultValue ?? (mode === "range" ? [min, max] : 0)),
      value: value === undefined ? undefined : toValues(value),
      // The shape of the value says which callback hears of it: a pair is a range.
      onValueChange: ([low, high]) => {
        if (low === undefined) return;
        if (high === undefined) onChange?.(low);
        else onRangeChange?.([low, high]);
      },
      disabled,
      label,
      formatValueText: formatTooltip,
      orientation,
    });
    const values = controller.getValues();

    // The thumbs are the controls: each one is looked at once, as the slider is attached.
    const checkedRef = useDiagnosticRef<HTMLDivElement>((element) => {
      for (const thumb of Array.from(element.querySelectorAll('[role="slider"]')))
        checkControlLabel(thumb, "Slider");
    }, ref);
    const renderThumb = (thumb: number) => {
      const v = values[thumb];
      if (v === undefined) return null;
      return (
        <div {...domProps(controller.getThumbProps(thumb))} className="wui-slider__thumb">
          {showTooltip && controller.isThumbActive(thumb) ? (
            <span {...domProps(controller.getTooltipProps())} className="wui-slider__tooltip">
              {controller.formatValue(v)}
            </span>
          ) : null}
        </div>
      );
    };

    return (
      <div
        ref={checkedRef}
        {...domProps(controller.getRootProps(), props)}
        className={cn(
          "wui-slider",
          orientation === "vertical" && "wui-slider--vertical",
          className,
        )}
        data-mode={mode}
      >
        <div {...domProps(controller.getTrackProps())} className="wui-slider__track">
          <div {...domProps(controller.getRangeProps())} className="wui-slider__fill" />
          {marks?.map((mark) => (
            <div
              key={mark.value}
              {...domProps(controller.getMarkProps(mark.value))}
              className="wui-slider__mark"
            >
              {mark.label && <span className="wui-slider__mark-label">{mark.label}</span>}
            </div>
          ))}
          {renderThumb(0)}
          {renderThumb(1)}
        </div>
        <FormValue
          component="slider"
          name={name}
          form={form}
          disabled={disabled}
          value={values.join(",")}
          // A value the owner holds stays as the owner has it.
          onReset={() =>
            value === undefined &&
            controller.syncValue(toValues(defaultValue ?? (mode === "range" ? [min, max] : 0)))
          }
        />
      </div>
    );
  },
);
Slider.displayName = "Slider";
