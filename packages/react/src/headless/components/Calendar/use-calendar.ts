import {
  type CalendarController,
  type CalendarRange,
  type CalendarWeekday,
  createCalendarController,
} from "@weiui/core";
import { type RefObject, useEffect } from "react";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useId } from "../../hooks/use-id";
import { readDirection } from "../../utils/page";

export interface UseCalendarOptions {
  /** The root's ID; the parts' IDs are derived from it. Generated when absent. */
  id?: string;
  /** "single" chooses a day; "range" a span of days. @default "single" */
  mode?: "single" | "range";
  /** The chosen day at first, when the calendar holds it itself. */
  defaultValue?: Date | null;
  /** The chosen day, when the owner holds it; `null` leaves the calendar to itself. */
  value?: Date | null;
  /** Called with the day a choice asks for, in single mode. */
  onValueChange?: (date: Date) => void;
  /** The chosen span, when the owner holds it, in range mode. */
  range?: CalendarRange;
  /** Called with a span once both of its ends are chosen. */
  onRangeChange?: (range: CalendarRange) => void;
  min?: Date;
  max?: Date;
  isDateDisabled?: (date: Date) => boolean;
  disabled?: boolean;
  /** @default 0 */
  firstDayOfWeek?: CalendarWeekday;
  /** @default "en-US" */
  locale?: string;
  /** Names the calendar. @default "Calendar" */
  label?: string;
  /** The first and the last year the year choice offers. */
  yearRange?: readonly [number, number];
  /** "month": the grid has the twelve months of a year. @default "day" */
  granularity?: "day" | "month";
  /** A span may have one end only, the other `null`: the first choice is reported at once. */
  openEnded?: boolean;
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
  const text = useLocalizedOptions("calendar", options.locale);
  const [controller] = useCoreController(() =>
    createCalendarController({
      ...text,
      id: options.id ?? generatedId,
      defaultValue: options.defaultValue,
      autoFocus: options.autoFocus,
      granularity: () => latest.current.granularity ?? "day",
      mode: () => latest.current.mode ?? "single",
      // A `null` from an owner who meant no value has always left the calendar to itself.
      value: () => latest.current.value ?? undefined,
      onValueChange: (date) => latest.current.onValueChange?.(date),
      range: () => latest.current.range,
      onRangeChange: (range) => latest.current.onRangeChange?.(range),
      openEnded: () => latest.current.openEnded ?? false,
      min: () => latest.current.min,
      max: () => latest.current.max,
      isDateDisabled: (date) => latest.current.isDateDisabled?.(date) ?? false,
      disabled: () => latest.current.disabled ?? false,
      firstDayOfWeek: () => latest.current.firstDayOfWeek ?? 0,
      label: () => latest.current.label,
      yearRange: () => latest.current.yearRange,
      monthChoice: () => latest.current.monthChoice ?? false,
      direction: readDirection,
    }),
  );
  // A date the owner changed — typed into a date picker's field — takes the tab stop with it.
  const held = options.value?.getTime();
  useEffect(() => {
    if (held !== undefined) controller.followValue();
  }, [controller, held]);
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
