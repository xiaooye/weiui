// Generated from packages/core/src/blueprint/components/calendar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 007ca7a06f49fac1
import type {
  CalendarDayState,
  CalendarGranularity,
  CalendarMode,
  CalendarRange,
  CalendarWeek,
  CalendarWeekday,
} from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface CalendarProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "mode"
    | "granularity"
    | "value"
    | "defaultValue"
    | "range"
    | "onRangeChange"
    | "openEnded"
    | "min"
    | "max"
    | "isDateDisabled"
    | "disabled"
    | "firstDayOfWeek"
    | "label"
    | "yearRange"
    | "monthChoice"
    | "autoFocus"
    | "locale"
    | "onValueChange"
    | "day"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  mode?: CalendarMode;
  granularity?: CalendarGranularity;
  /**
   * The owner's value, while it holds one: shown as given, and changes are only reported.
   * `bind:value`.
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
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: Date | null) => void;
  /** The content of its day slot. */
  day?: Snippet<
    [
      {
        date: NonNullable<
          NonNullable<
            NonNullable<readonly CalendarWeek[]> extends readonly (infer Each)[] ? Each : unknown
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
        state: CalendarDayState;
      },
    ]
  >;
}
