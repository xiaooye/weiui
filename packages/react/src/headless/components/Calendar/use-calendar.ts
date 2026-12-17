import {
  type CalendarController,
  type CalendarRange,
  type CalendarWeekday,
  createCalendarController,
} from "@weiui/core";
import { type RefObject, useEffect } from "react";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";
import { readDirection } from "../../utils/page";

export interface UseCalendarOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** "single" chooses a day; "range" a span of days. @default "single" */
  mode?: "single" | "range";
  /** The chosen day at first, when the calendar holds it itself. */
  defaultValue?: Date;
  /** The chosen day, when the owner holds it. */
  value?: Date;
  /** Called with the day a choice asks for, in single mode. */
  onValueChange?: (date: Date) => void;
  /** The chosen span, when the owner holds it, in range mode. */
  range?: CalendarRange;
  /** Called with a span once both of its ends are chosen. */
  onRangeChange?: (range: [Date, Date]) => void;
  minDate?: Date;
  maxDate?: Date;
  isDateDisabled?: (date: Date) => boolean;
  disabled?: boolean;
  /** @default 0 */
  firstDayOfWeek?: CalendarWeekday;
  /** @default "en-US" */
  locale?: string;
  /** Names the calendar. @default "Calendar" */
  label?: string;
  /** The first and the last year the year choice offers. */
  yearRange?: [number, number];
  /** The header offers the month and the year as two choices instead of a title. */
  monthChoice?: boolean;
  /** Focus goes to the chosen day (or today) once the calendar is first rendered. */
  autoFocus?: boolean;
}

/**
 * Core's calendar, bound to the calling component: the component renders again when the calendar
 * changes, and the controller always reads the options of the latest render.
 */
export function useCalendar(options: UseCalendarOptions): CalendarController {
  const generatedId = useId("calendar");
  const latest = useLatest(options);
  const [controller] = useCoreController(() =>
    createCalendarController({
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      autoFocus: options.autoFocus,
      mode: () => latest.current.mode ?? "single",
      // A `null` from an owner who meant no value has always left the calendar to itself.
      value: () => latest.current.value ?? undefined,
      onValueChange: (date) => latest.current.onValueChange?.(date),
      range: () => latest.current.range,
      onRangeChange: ([start, end]) => latest.current.onRangeChange?.([start, end]),
      min: () => latest.current.minDate,
      max: () => latest.current.maxDate,
      isDateDisabled: (date) => latest.current.isDateDisabled?.(date) ?? false,
      disabled: () => latest.current.disabled ?? false,
      firstDayOfWeek: () => latest.current.firstDayOfWeek ?? 0,
      locale: () => latest.current.locale,
      label: () => latest.current.label,
      yearRange: () => latest.current.yearRange,
      monthChoice: () => latest.current.monthChoice ?? false,
      direction: readDirection,
    }),
  );
  return controller;
}

/**
 * Puts focus where Core asks for it, once the day is rendered: a key may have moved focus into a
 * month that was not on the page yet. `element` is the calendar's root, or any element in it.
 */
export function useCalendarFocus(
  controller: CalendarController,
  element: RefObject<HTMLElement | null>,
): void {
  const pending = controller.getState().focusPending;
  useEffect(() => {
    if (pending) controller.applyFocus(element.current);
  }, [controller, element, pending]);
}
