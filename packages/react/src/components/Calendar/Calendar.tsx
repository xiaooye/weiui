// Generated from packages/core/src/blueprint/components/calendar.ts by packages/react/scripts/generate.ts: change the blueprint, not this file.
// @generated cd763236634051c9
"use client";
import type {
  CalendarController,
  CalendarGranularity,
  CalendarMode,
  CalendarRange,
  CalendarWeekday,
} from "@weiui/core";
import {
  type ComponentPropsWithoutRef,
  createContext,
  Fragment,
  forwardRef,
  type ReactNode,
  useMemo,
  useRef,
} from "react";
import { useCalendar } from "../../headless/components/Calendar/use-calendar";
import { useFocusApply } from "../../headless/hooks/use-page";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { useProvided } from "../../provider/config";
import { cn } from "../../utils/cn";

/** What Calendar gives its parts: a new object each render, so that each reads the controller afresh. */
const CalendarContext = /* @__PURE__ */ createContext<{
  readonly controller: CalendarController;
} | null>(null);

export interface CalendarProps
  extends Omit<
    ComponentPropsWithoutRef<"div">,
    | "autoFocus"
    | "children"
    | "day"
    | "defaultValue"
    | "disabled"
    | "firstDayOfWeek"
    | "granularity"
    | "isDateDisabled"
    | "label"
    | "locale"
    | "max"
    | "min"
    | "mode"
    | "monthChoice"
    | "onRangeChange"
    | "onValueChange"
    | "openEnded"
    | "range"
    | "value"
    | "yearRange"
  > {
  mode?: CalendarMode;
  granularity?: CalendarGranularity;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported. With
   * `onValueChange`, the owner holds it.
   */
  value?: Date | null;
  /** The chosen day at first, when the calendar holds it itself. */
  defaultValue?: Date | null;
  /** The owner's span, in range mode, for an owner that holds it itself. */
  range?: CalendarRange;
  /**
   * Called with a span once both of its ends are chosen, first to last: the consumer's to keep.
   * With `openEnded`, also with a span of one end, the other `null`.
   */
  onRangeChange?: (range: CalendarRange) => void;
  /** A span may have one end only: the first choice is reported at once. */
  openEnded?: boolean;
  /** The earliest day that can be chosen. Its time of day does not count. */
  min?: Date;
  /** The latest day that can be chosen. Its time of day does not count. */
  max?: Date;
  /** Rules out further days, one at a time. */
  isDateDisabled?: (date: Date) => boolean;
  /** Rules out every day. */
  disabled?: boolean;
  /** The weekday the grid's rows start on. */
  firstDayOfWeek?: CalendarWeekday;
  /** Names the calendar. */
  label?: string;
  /**
   * The first and the last year the year choice offers. Of a span of more than 150 years it lists
   * those within 50 of the year on show, then every tenth up to 200 away, then every hundredth:
   * choosing one brings the years around it.
   */
  yearRange?: readonly [number, number];
  /**
   * The header offers the month and the year as two choices (`getMonthSelectProps`,
   * `getYearSelectProps`) instead of a title. The grid, which a title would name, is named by the
   * month itself then.
   */
  monthChoice?: boolean;
  /** Focus goes to the focused day as soon as the runtime has first rendered it. */
  autoFocus?: boolean;
  /** The BCP 47 locale its month and weekday names follow. Default: the provider's. */
  locale?: string;
  /** Called with the day a choice asks for, in single mode. */
  onValueChange?: (date: Date) => void;
  /** The content of its `day` slot, or a function of what it gives that content. */
  day?:
    | ReactNode
    | ((scope: {
        date: NonNullable<
          NonNullable<
            NonNullable<ReturnType<CalendarController["getWeeks"]>> extends readonly (infer Each)[]
              ? Each
              : unknown
          > extends infer Each
            ? Each extends unknown
              ? "days" extends keyof Each
                ? Each["days"]
                : undefined
              : never
            : never
        > extends readonly (infer Each)[]
          ? Each
          : unknown;
        state: ReturnType<CalendarController["getDayState"]>;
      }) => ReactNode);
  /** This part has no default content slot; children are not rendered. */
  children?: ReactNode;
}

export const Calendar = /* @__PURE__ */ Object.assign(
  /* @__PURE__ */ forwardRef<HTMLDivElement, CalendarProps>(function Calendar(
    {
      mode = "single",
      granularity = "day",
      value,
      defaultValue,
      range,
      onRangeChange,
      openEnded = false,
      min,
      max,
      isDateDisabled,
      disabled = false,
      firstDayOfWeek = 0,
      label,
      yearRange,
      monthChoice = false,
      autoFocus = false,
      locale,
      onValueChange,
      day,
      children,
      className,
      ...rest
    },
    ref,
  ) {
    const weiui = useProvided();
    const elementRef = useRef<HTMLDivElement>(null);
    const controller = useCalendar({
      id: rest.id,
      mode,
      granularity,
      value,
      defaultValue,
      onValueChange,
      range,
      onRangeChange,
      openEnded,
      min,
      max,
      isDateDisabled,
      disabled,
      firstDayOfWeek,
      label,
      yearRange,
      monthChoice,
      autoFocus,
      locale: locale ?? weiui.locale,
    });
    useFocusApply(controller.getState().focusPending, () =>
      controller.applyFocus(elementRef.current),
    );
    const setRef = useMemo(() => mergeRefs<HTMLDivElement>(ref, elementRef), [ref]);
    return (
      <CalendarContext.Provider value={{ controller }}>
        <div
          ref={setRef}
          {...domProps<ComponentPropsWithoutRef<"div">>(controller.getRootProps(), rest)}
          className={cn("wui-calendar", className)}
        >
          <div
            {...domProps<ComponentPropsWithoutRef<"div">>(controller.getHeaderProps())}
            className="wui-calendar__header"
          >
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(
                controller.getPreviousTriggerProps(),
              )}
              className="wui-calendar__nav"
            >
              {"‹"}
            </button>
            {monthChoice ? (
              <div className="wui-calendar__dropdowns">
                {!(granularity === "month") ? (
                  <select
                    {...domProps<ComponentPropsWithoutRef<"select">>(
                      controller.getMonthSelectProps(),
                    )}
                    className="wui-calendar__select"
                  >
                    {controller.getMonthOptions().map((option) => (
                      <Fragment key={option.month}>
                        <option value={option.month}>{option.label}</option>
                      </Fragment>
                    ))}
                  </select>
                ) : null}
                <select
                  {...domProps<ComponentPropsWithoutRef<"select">>(controller.getYearSelectProps())}
                  className="wui-calendar__select"
                >
                  {controller.getYearOptions().map((year) => (
                    <Fragment key={year}>
                      <option value={year}>{year}</option>
                    </Fragment>
                  ))}
                </select>
              </div>
            ) : (
              <span
                {...domProps<ComponentPropsWithoutRef<"span">>(controller.getTitleProps())}
                className="wui-calendar__title"
              >
                {controller.getMonthLabel()}
              </span>
            )}
            <button
              {...domProps<ComponentPropsWithoutRef<"button">>(controller.getNextTriggerProps())}
              className="wui-calendar__nav"
            >
              {"›"}
            </button>
          </div>
          <table
            {...domProps<ComponentPropsWithoutRef<"table">>(controller.getGridProps())}
            className="wui-calendar__grid"
          >
            {!(granularity === "month") ? (
              <thead>
                <tr>
                  {controller.getWeekdays().map((weekday) => (
                    <Fragment key={weekday.day}>
                      <th
                        {...domProps<ComponentPropsWithoutRef<"th">>(
                          controller.getWeekdayProps(weekday),
                        )}
                        className="wui-calendar__weekday"
                      >
                        {weekday.label}
                      </th>
                    </Fragment>
                  ))}
                </tr>
              </thead>
            ) : null}
            <tbody>
              {controller.getWeeks().map((week) => (
                <Fragment key={week.key}>
                  <tr>
                    {week.days.map((date) => (
                      <Fragment key={date.toISOString()}>
                        <td
                          {...domProps<ComponentPropsWithoutRef<"td">>(
                            controller.getCellProps(date),
                          )}
                          className="wui-calendar__day"
                        >
                          <button
                            {...domProps<ComponentPropsWithoutRef<"button">>(
                              controller.getDayProps(date),
                            )}
                            className="wui-calendar__day-btn"
                          >
                            {(typeof day === "function"
                              ? day({ date: date, state: controller.getDayState(date) })
                              : day) ?? controller.getDayLabel(date)}
                          </button>
                        </td>
                      </Fragment>
                    ))}
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </CalendarContext.Provider>
    );
  }),
  { displayName: "Calendar" },
);
