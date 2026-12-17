"use client";
import { partSelector } from "@weiui/core";
import { type FocusEvent, forwardRef, type ReactNode, useCallback, useEffect, useRef } from "react";
import { useFloatingMenu } from "../../headless";
import { useDatePicker } from "../../headless/components/DatePicker/use-date-picker";
import { useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useReturnFocus } from "../../headless/hooks/use-return-focus";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";
import { Calendar } from "../Calendar";
import { Portal } from "../Portal";

export interface DatePickerPreset {
  label: string;
  value: Date | [Date, Date];
}

export interface DatePickerProps {
  /** Controlled date value in single-mode. Pair with onValueChange. */
  value?: Date;
  /** Uncontrolled initial value in single-mode. Ignored when `value` is set. */
  defaultValue?: Date;
  /** Called when the selected date changes in single-mode. */
  onValueChange?: (date: Date | null) => void;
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
  range?: [Date | null, Date | null];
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
      onValueChange,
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
      range,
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
      onValueChange,
      disabled,
      label,
      locale,
      mode,
      range,
      onRangeChange,
      clearable,
      minDate,
      maxDate,
      isDateDisabled,
    });
    const open = controller.isOpen();

    const { refs, floatingStyles } = useFloatingMenu({
      open,
      side: "bottom",
      align: "start",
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

    // The trigger and the field are the picker's own: their click is what opens and closes it.
    useOutsidePress([contentRef, controlRef], controller, open);
    // The trigger hands focus over to the popup and takes it back.
    useReturnFocus(open && variant === "trigger", contentRef, triggerRef);

    // The field keeps focus while the popup is open, unless the keyboard goes into the calendar
    // (ArrowDown): Core counts those asks, and the page moves focus to the calendar's day.
    const inputRef = useRef<HTMLInputElement | null>(null);
    const refocusing = useRef(false);
    const entry = controller.getState().calendarEntry;
    useEffect(() => {
      if (entry === 0) return;
      const day = contentRef.current?.querySelector<HTMLElement>(
        `${partSelector("calendar", "day")}[tabindex="0"]`,
      );
      day?.focus();
    }, [entry]);
    // ... and Escape, or a day picked, closes the popup and gives focus back to the field, which
    // must not open the popup again as it takes it.
    useEffect(() => {
      const popup = contentRef.current;
      if (!open || variant !== "input" || popup === null) return;
      return () => {
        const focused = document.activeElement;
        if (focused === null || focused === document.body || popup.contains(focused)) {
          refocusing.current = true;
          inputRef.current?.focus();
          refocusing.current = false;
        }
      };
    }, [open, variant]);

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
                ref={inputRef}
                {...domProps(controller.getInputProps(), {
                  placeholder,
                  // Taking focus back from the popup is no ask to open it.
                  onFocus: (event: FocusEvent<HTMLInputElement>) => {
                    if (refocusing.current) event.preventDefault();
                  },
                })}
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
                  range={mode === "range" ? [start, end] : undefined}
                  mode={mode}
                  // Opened from the trigger, focus goes to the chosen day, or today.
                  autoFocus={variant === "trigger"}
                  onValueChange={controller.choose}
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
