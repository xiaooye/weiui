import {
  type CalendarRange,
  createDatePickerController,
  type DatePickerController,
} from "@weiui/core";
import { type RefObject, useEffect } from "react";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";

export interface UseDatePickerOptions {
  /** The picker's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** "single" for a date, "range" for a span. @default "single" */
  mode?: "single" | "range";
  /** The chosen date at first, when the picker holds it itself. */
  defaultValue?: Date;
  /** The chosen date, when the owner holds it. */
  value?: Date;
  /** Called with the date a choice asks for; `null` when it is cleared. */
  onChange?: (date: Date | null) => void;
  /** The chosen span, when the owner holds it, in range mode. */
  rangeValue?: CalendarRange;
  /** Called with a span once both of its ends are chosen. */
  onRangeChange?: (range: [Date, Date]) => void;
  disabled?: boolean;
  /** Names the trigger, or the field. */
  label?: string;
  /** @default "en-US" */
  locale?: string;
  /** Offers a button that clears the date. */
  clearable?: boolean;
}

/**
 * Core's date picker, bound to the calling component: the component renders again when the picker
 * changes, and the controller always reads the options of the latest render.
 */
export function useDatePicker(options: UseDatePickerOptions): DatePickerController {
  const generatedId = useId("date-picker");
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createDatePickerController({
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      mode: () => latest.current.mode ?? "single",
      // A `null` from an owner who meant no value has always left the picker to itself.
      value: () => latest.current.value ?? undefined,
      onValueChange: (next) => latest.current.onChange?.(next),
      range: () => latest.current.rangeValue,
      onRangeChange: ([start, end]) => latest.current.onRangeChange?.([start, end]),
      disabled: () => latest.current.disabled ?? false,
      label: () => latest.current.label,
      locale: () => latest.current.locale,
      clearable: () => latest.current.clearable ?? false,
    }),
  );
  return controller;
}

/**
 * Gives focus back to `target` when the popup closes while focus is in it — a day was picked, or
 * Escape pressed — instead of letting it fall to the page with the popup. Focus a press outside
 * has taken somewhere else stays there.
 */
export function useReturnFocus(
  open: boolean,
  content: RefObject<HTMLElement | null>,
  target: RefObject<HTMLElement | null>,
): void {
  useEffect(() => {
    const popup = content.current;
    if (!open || popup === null) return;
    return () => {
      const focused = document.activeElement;
      // The popup is gone by now: focus that was in it is on the page itself, or still on the
      // detached element, depending on the browser.
      if (focused === null || focused === document.body || popup.contains(focused))
        target.current?.focus();
    };
  }, [open, content, target]);
}
