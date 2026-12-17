"use client";
import { forwardRef, type ReactNode, useCallback, useRef } from "react";
import { useFloatingMenu } from "../../headless";
import {
  useDatePicker,
  useReturnFocus,
} from "../../headless/components/DatePicker/use-date-picker";
import { useOutsidePress } from "../../headless/components/Dialog/use-dialog";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";
import { Calendar } from "../Calendar";
import { Portal } from "../Portal";

export interface DatePickerPreset {
  label: string;
  value: Date | [Date, Date];
}

export interface DatePickerProps {
  /** Controlled date value in single-mode. Pair with onChange. */
  value?: Date;
  /** Uncontrolled initial value in single-mode. Ignored when `value` is set. */
  defaultValue?: Date;
  /** Called when the selected date changes in single-mode. */
  onChange?: (date: Date | null) => void;
  /** Placeholder text shown when empty. */
  placeholder?: string;
  /** Disables interaction and applies the disabled styling. */
  disabled?: boolean;
  /** Earliest selectable date. Dates before this are disabled. */
  minDate?: Date;
  /** Latest selectable date. Dates after this are disabled. */
  maxDate?: Date;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
  /** Accessible label for the date picker. */
  label?: string;
  /** BCP 47 locale tag. Defaults to "en-US". */
  locale?: string;
  /** 0=Sunday ... 6=Saturday. Defaults to 0. */
  firstDayOfWeek?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Optional predicate to disable arbitrary dates in the calendar. */
  isDateDisabled?: (date: Date) => boolean;
  /** Visual variant. `trigger` is button-style, `input` exposes a typed input. */
  variant?: "trigger" | "input";
  /** "single" for a single date, "range" for start+end tuple. */
  mode?: "single" | "range";
  /** Range-mode value. */
  rangeValue?: [Date | null, Date | null];
  /** Fires in range mode when a complete range is selected. */
  onRangeChange?: (range: [Date, Date]) => void;
  /** Preset chips rendered above the calendar. */
  presets?: DatePickerPreset[];
  /** Shows a clear button that resets the value. */
  clearable?: boolean;
  /** Enables year + month dropdowns in the calendar header. */
  showYearMonthDropdowns?: boolean;
  /** Form field name. Renders a hidden input for form submit. */
  name?: string;
  /** Custom content slot above the calendar. */
  topSlot?: ReactNode;
}

export const DatePicker = forwardRef<HTMLDivElement, DatePickerProps>(
  (
    {
      value,
      defaultValue,
      onChange,
      placeholder = "Select date...",
      disabled,
      minDate,
      maxDate,
      className,
      label,
      locale = "en-US",
      firstDayOfWeek,
      isDateDisabled,
      variant = "trigger",
      mode = "single",
      rangeValue,
      onRangeChange,
      presets,
      clearable,
      showYearMonthDropdowns,
      name,
      topSlot,
    },
    ref,
  ) => {
    const controller = useDatePicker({
      value,
      defaultValue,
      onChange,
      disabled,
      label,
      locale,
      mode,
      rangeValue,
      onRangeChange,
      clearable,
    });
    const open = controller.isOpen();

    const { refs, floatingStyles } = useFloatingMenu({
      open,
      placement: "bottom-start",
      offsetPx: 4,
      collisionPadding: 8,
    });

    const controlRef = useRef<HTMLDivElement>(null);
    const contentRef = useRef<HTMLDivElement | null>(null);
    const triggerRef = useRef<HTMLButtonElement | null>(null);
    const setContent = useCallback(
      (element: HTMLDivElement | null) => {
        contentRef.current = element;
        refs.setFloating(element);
      },
      [refs],
    );
    const setTrigger = useCallback(
      (element: HTMLButtonElement | null) => {
        triggerRef.current = element;
        refs.setReference(element);
      },
      [refs],
    );

    useOutsidePress(contentRef, controller, open, (event) => {
      // The trigger and the field are the picker's own: their click is what opens and closes it.
      if (event.target instanceof Node && controlRef.current?.contains(event.target))
        event.preventDefault();
    });
    // The field keeps focus while the popup is open; only the trigger hands it over and back.
    useReturnFocus(open && variant === "trigger", contentRef, triggerRef);

    const [start, end] = controller.getRange();
    const clear = controller.canClear() && (
      <button {...domProps(controller.getClearProps())} className="wui-date-picker__clear">
        &times;
      </button>
    );

    return (
      <div
        ref={ref}
        {...domProps(controller.getRootProps())}
        className={cn("wui-date-picker", className)}
      >
        <div ref={controlRef}>
          {variant === "input" ? (
            <div ref={refs.setReference} className="wui-date-picker__input-wrapper">
              <input
                {...domProps(controller.getInputProps(), { placeholder })}
                // React names the event of each keystroke `onChange`; Core keeps what was typed.
                onChange={(event) => controller.input(event.currentTarget.value)}
                className="wui-date-picker__input"
              />
              {clear}
            </div>
          ) : (
            <div className="wui-date-picker__trigger-row">
              <button
                ref={setTrigger}
                {...domProps(controller.getTriggerProps())}
                className="wui-date-picker__trigger"
              >
                {controller.getText() || (
                  <span className="wui-date-picker__placeholder">{placeholder}</span>
                )}
              </button>
              {clear}
            </div>
          )}
          {name && <input {...domProps(controller.getHiddenInputProps(name))} />}
          {open && (
            <Portal>
              <div
                ref={setContent}
                {...domProps(controller.getContentProps(), { style: floatingStyles })}
                className="wui-date-picker__dropdown"
              >
                {topSlot}
                {presets && presets.length > 0 && (
                  <div
                    {...domProps(controller.getPresetsProps())}
                    className="wui-date-picker__presets"
                  >
                    {presets.map((preset) => (
                      <button
                        key={preset.label}
                        {...domProps(controller.getPresetProps(preset.value))}
                        className="wui-date-picker__preset"
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                )}
                <Calendar
                  value={mode === "single" ? (controller.getValue() ?? undefined) : undefined}
                  rangeValue={mode === "range" ? [start, end] : undefined}
                  mode={mode}
                  // Opened from the trigger, focus goes to the chosen day, or today.
                  autoFocus={variant === "trigger"}
                  onChange={controller.choose}
                  onRangeChange={controller.chooseRange}
                  minDate={minDate}
                  maxDate={maxDate}
                  locale={locale}
                  firstDayOfWeek={firstDayOfWeek}
                  isDateDisabled={isDateDisabled}
                  showYearMonthDropdowns={showYearMonthDropdowns}
                />
              </div>
            </Portal>
          )}
        </div>
      </div>
    );
  },
);
DatePicker.displayName = "DatePicker";
