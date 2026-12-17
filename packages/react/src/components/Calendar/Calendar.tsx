"use client";
import type { CalendarDayState } from "@weiui/core";
import { forwardRef, type ReactNode, useRef } from "react";
import { useCalendar, useCalendarFocus } from "../../headless/components/Calendar/use-calendar";
import { domProps } from "../../headless/utils/dom-props";
import { cn } from "../../utils/cn";

export interface CalendarDayInfo {
  isToday: boolean;
  isSelected: boolean;
  isOutsideMonth: boolean;
  isDisabled: boolean;
  /** Only set when `mode="range"` and the day sits inside the selected span. */
  isInRange?: boolean;
  /** Whether this is the start of the current range selection. */
  isRangeStart?: boolean;
  /** Whether this is the end of the current range selection. */
  isRangeEnd?: boolean;
}

export interface CalendarProps {
  /** Controlled date value in single-mode. Pair with onValueChange. */
  value?: Date;
  /** Initial date for uncontrolled single-mode. */
  defaultValue?: Date;
  /** Called when the selected date changes in single-mode. */
  onValueChange?: (date: Date) => void;
  /** Earliest selectable date. Dates before this are disabled. */
  minDate?: Date;
  /** Latest selectable date. Dates after this are disabled. */
  maxDate?: Date;
  /** Disables interaction and applies the disabled styling. */
  disabled?: boolean;
  /** Additional CSS classes merged onto the root element. */
  className?: string;
  /** Accessible label for the calendar. */
  label?: string;
  /** BCP 47 locale tag (e.g. "en-US", "fr-FR"). Defaults to "en-US". */
  locale?: string;
  /** 0=Sunday, 1=Monday, ... 6=Saturday. Defaults to 0. */
  firstDayOfWeek?: 0 | 1 | 2 | 3 | 4 | 5 | 6;
  /** Optional predicate to disable arbitrary dates. */
  isDateDisabled?: (date: Date) => boolean;
  /** "single" selects a date; "range" selects a [start, end] pair. */
  mode?: "single" | "range";
  /** Range-mode value. */
  range?: [Date | null, Date | null];
  /** Fires when a range selection changes. */
  onRangeChange?: (range: [Date, Date]) => void;
  /** Render dropdowns in the header for fast month/year navigation. */
  showYearMonthDropdowns?: boolean;
  /** Range of years to list in the year dropdown. Defaults to ±50. */
  yearRange?: [number, number];
  /** Replace the inner day cell UI with custom content. */
  renderDay?: (date: Date, info: CalendarDayInfo) => ReactNode;
  /** Focus the selected day (or today) on mount. */
  autoFocus?: boolean;
}

/** What `renderDay` is told about a day: Core's account of it, by the names this prop has used. */
function dayInfo(day: CalendarDayState): CalendarDayInfo {
  return {
    isToday: day.today,
    isSelected: day.selected,
    isOutsideMonth: day.outside,
    isDisabled: day.disabled,
    isInRange: day.inRange,
    isRangeStart: day.rangeStart,
    isRangeEnd: day.rangeEnd,
  };
}

export const Calendar = forwardRef<HTMLDivElement, CalendarProps>(
  (
    {
      className,
      locale = "en-US",
      firstDayOfWeek = 0,
      mode = "single",
      showYearMonthDropdowns,
      renderDay,
      ...options
    },
    ref,
  ) => {
    const controller = useCalendar({
      ...options,
      locale,
      firstDayOfWeek,
      mode,
      monthChoice: showYearMonthDropdowns,
    });
    const gridRef = useRef<HTMLTableElement>(null);
    useCalendarFocus(controller, gridRef);

    return (
      <div
        ref={ref}
        {...domProps(controller.getRootProps())}
        className={cn("wui-calendar", className)}
      >
        <div {...domProps(controller.getHeaderProps())} className="wui-calendar__header">
          <button {...domProps(controller.getPreviousTriggerProps())} className="wui-calendar__nav">
            &lsaquo;
          </button>
          {showYearMonthDropdowns ? (
            <div className="wui-calendar__dropdowns">
              <select
                {...domProps(controller.getMonthSelectProps())}
                className="wui-calendar__select"
              >
                {controller.getMonthOptions().map((option) => (
                  <option key={option.month} value={option.month}>
                    {option.label}
                  </option>
                ))}
              </select>
              <select
                {...domProps(controller.getYearSelectProps())}
                className="wui-calendar__select"
              >
                {controller.getYearOptions().map((year) => (
                  <option key={year} value={year}>
                    {year}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <span {...domProps(controller.getTitleProps())} className="wui-calendar__title">
              {controller.getMonthLabel()}
            </span>
          )}
          <button {...domProps(controller.getNextTriggerProps())} className="wui-calendar__nav">
            &rsaquo;
          </button>
        </div>
        <table
          ref={gridRef}
          {...domProps(controller.getGridProps())}
          className="wui-calendar__grid"
        >
          <thead>
            <tr>
              {controller.getWeekdays().map((weekday) => (
                <th
                  key={weekday.day}
                  {...domProps(controller.getWeekdayProps(weekday))}
                  className="wui-calendar__weekday"
                >
                  {weekday.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {controller.getWeeks().map((week) => (
              <tr key={week.key}>
                {week.days.map((day) => (
                  <td
                    key={day.toISOString()}
                    {...domProps(controller.getCellProps(day))}
                    className="wui-calendar__day"
                  >
                    <button
                      {...domProps(controller.getDayProps(day))}
                      className="wui-calendar__day-btn"
                    >
                      {renderDay
                        ? renderDay(day, dayInfo(controller.getDayState(day)))
                        : day.getDate()}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  },
);
Calendar.displayName = "Calendar";
