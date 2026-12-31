import {
  isPartElement,
  ownParts,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import {
  type CalendarStrings,
  calendarStrings,
  type LocalizedOptions,
  localizedStrings,
} from "../i18n";
import { createIds } from "../ids";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  compareDays,
  fieldValue,
  type Live,
  live,
  prevent,
  updateStore,
} from "./shared";

/** `"single"` chooses one day; `"range"` chooses a span of days, by a click on each end. */
export type CalendarMode = "single" | "range";
/** What is chosen: a day, or a whole month, which its first day stands for. */
export type CalendarGranularity = "day" | "month";
/** A day of the week as `Date.prototype.getDay()` counts them: 0 is Sunday. */
export type CalendarWeekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;
/** A span of days by its two ends, first and last. An end not chosen yet is `null`. */
export type CalendarRange = readonly [Date | null, Date | null];

export interface CalendarState {
  /** The year of the month on show. */
  year: number;
  /** The month on show, counted from 0 as `Date` counts months. */
  month: number;
  /**
   * The day that holds the grid's one tab stop, and that the arrow keys move from. It is always a
   * day the grid shows: moving it to another month shows that month.
   */
  focused: Date;
  /**
   * Focus is to go to the focused day as soon as the runtime has rendered it — a key moved it,
   * maybe into a month not rendered yet. The runtime then calls `applyFocus`.
   */
  focusPending: boolean;
  /** The chosen day, while the calendar holds it itself. */
  value: Date | null;
  /** The chosen span, while the calendar holds it itself. */
  range: CalendarRange;
  /** In range mode, the end picked first, waiting for the other. */
  anchor: Date | null;
}

export interface CalendarOptions extends LocalizedOptions<CalendarStrings> {
  id: string;
  /** @remarks Whether one date or a start and end date can be selected.  @default "single" */
  mode?: Live<CalendarMode>;
  /**
   * @remarks `month`: the grid has the twelve months of a year, and what is chosen is a month, as
   * its first day.  @default "day"
   */
  granularity?: Live<CalendarGranularity>;
  /** The chosen day at first, when the calendar holds it itself. */
  defaultValue?: Date | null;
  /**
   * The owner's chosen day, for an owner that holds it itself (`null`: none). While this returns
   * anything but `undefined`, the calendar shows exactly that and changes nothing on its own: a
   * choice only reports the day it asks for, through `onValueChange`.
   */
  value?: () => Date | null | undefined;
  /** Called with the day a choice asks for, in single mode. */
  onValueChange?: (date: Date) => void;
  /** The owner's span, in range mode, for an owner that holds it itself. */
  range?: () => CalendarRange | undefined;
  /**
   * Called with a span once both of its ends are chosen, first to last: the consumer's to keep.
   * With `openEnded`, also with a span of one end, the other `null`.
   */
  onRangeChange?: (range: CalendarRange) => void;
  /** A span may have one end only: the first choice is reported at once. @default false */
  openEnded?: Live<boolean>;
  /** The earliest day that can be chosen. Its time of day does not count. */
  min?: Live<Date | undefined>;
  /** The latest day that can be chosen. Its time of day does not count. */
  max?: Live<Date | undefined>;
  /** Rules out further days, one at a time. */
  isDateDisabled?: (date: Date) => boolean;
  /** Rules out every day. */
  disabled?: Live<boolean>;
  /** The weekday the grid's rows start on. @default 0, Sunday */
  firstDayOfWeek?: Live<CalendarWeekday>;
  /** Names the calendar. @default the strings table's `calendar.label` */
  label?: Live<string | undefined>;
  /**
   * The first and the last year the year choice offers. Of a span of more than 150 years it lists
   * those within 50 of the year on show, then every tenth up to 200 away, then every hundredth:
   * choosing one brings the years around it. @default those of `min` and `max`, and 50
   * years from the year on show where there is no such bound
   */
  yearRange?: Live<readonly [number, number] | undefined>;
  /**
   * The header offers the month and the year as two choices (`getMonthSelectProps`,
   * `getYearSelectProps`) instead of a title. The grid, which a title would name, is named by the
   * month itself then. @default false
   */
  monthChoice?: Live<boolean>;
  /** Focus goes to the focused day as soon as the runtime has first rendered it. */
  autoFocus?: boolean;
  /** Today. Read each time it is needed, never at import. @default the clock's */
  today?: () => Date;
  /**
   * Reads the writing direction an element is laid out in. Right to left, the left and right
   * arrows follow what the eye sees: the right arrow goes back a day. @default left to right
   */
  direction?: (element: unknown) => "ltr" | "rtl";
}

/** The years from `first` to `last` to choose from while `year` shows: all, or fewer the farther. */
function yearsNear(year: number, first: number, last: number): number[] {
  if (last - first <= 150)
    return Array.from({ length: Math.max(0, last - first + 1) }, (_, index) => first + index);
  const years = new Set([first, last]);
  const add = (from: number, to: number, step: number) => {
    const start = Math.ceil(Math.max(first, from) / step) * step;
    for (let each = start; each <= Math.min(last, to); each += step) years.add(each);
  };
  add(first, last, 100);
  add(year - 200, year + 200, 10);
  add(year - 50, year + 50, 1);
  return [...years].sort((a, b) => a - b);
}

/** How one day shows on the grid. */
export interface CalendarDayState {
  today: boolean;
  /** The chosen day, or an end of the chosen span. */
  selected: boolean;
  /** The day belongs to the month before or after the one on show. */
  outside: boolean;
  disabled: boolean;
  /** The day lies within the chosen span, its ends included. */
  inRange: boolean;
  rangeStart: boolean;
  rangeEnd: boolean;
  /** The day holds the grid's tab stop. */
  focused: boolean;
}

/** One row of the grid: seven days, the first of them on `firstDayOfWeek`. */
export interface CalendarWeek {
  /** Tells the rows apart: the first day, as `YYYY-MM-DD`. */
  key: string;
  days: readonly Date[];
}

/** One column heading of the grid. */
export interface CalendarWeekdayName {
  day: CalendarWeekday;
  /** The weekday's short name in the locale. */
  label: string;
}

/** One month the month choice offers. */
export interface CalendarMonthOption {
  /** Counted from 0, as `Date` counts months. */
  month: number;
  label: string;
}

export interface CalendarController extends Controller<CalendarState> {
  /** The chosen day: the owner's while it holds it. */
  getValue(): Date | null;
  /** The chosen span: the owner's while it holds it. */
  getRange(): CalendarRange;
  /** The month on show, as six weeks: the days before and after it fill the first and last. */
  getWeeks(): readonly CalendarWeek[];
  getWeekdays(): readonly CalendarWeekdayName[];
  /** The month on show and its year, as the locale writes them: "January 2025". */
  getMonthLabel(): string;
  getMonthOptions(): readonly CalendarMonthOption[];
  getYearOptions(): readonly number[];
  /** What a day of the grid shows: its number, or the month's short name. */
  getDayLabel(date: Date): string;
  getDayState(date: Date): CalendarDayState;
  isDayDisabled(date: Date): boolean;
  /**
   * Chooses a day, unless it is ruled out. In range mode a first choice marks one end, and the
   * second completes the span, which is then reported.
   */
  select(date: Date): void;
  /** Shows a month; the focused day moves along to the same day of it, or its last. */
  showMonth(year: number, month: number): void;
  showPreviousMonth(): void;
  showNextMonth(): void;
  /** Moves the tab stop to a day, shows its month, and asks the runtime to put focus there. */
  focusDay(date: Date): void;
  /**
   * The runtime has rendered the focused day: puts focus on it, if focus is pending. `element` is
   * the calendar's root, or any element in it.
   */
  applyFocus(element: unknown): void;
  /**
   * The owner's date has changed — typed into a date picker's field, say: its day becomes the tab
   * stop and its month is shown, without moving focus. A runtime calls it as the owner's value
   * changes; a date that has not changed since the last call leaves the calendar as it is.
   * `held` is the date as the runtime has it, for one that keeps a value in step by handing it
   * over; without it, `value` is read.
   */
  followValue(held?: Date | null): void;
  getRootProps(): WeiDOMProps;
  getHeaderProps(): WeiDOMProps;
  getPreviousTriggerProps(): WeiDOMProps;
  getNextTriggerProps(): WeiDOMProps;
  getTitleProps(): WeiDOMProps;
  getMonthSelectProps(): WeiDOMProps;
  getYearSelectProps(): WeiDOMProps;
  getGridProps(): WeiDOMProps;
  getWeekdayProps(weekday: CalendarWeekdayName): WeiDOMProps;
  /** The grid cell that holds a day: the cell carries the selection, as the grid pattern has it. */
  getCellProps(date: Date): WeiDOMProps;
  /** The day's button, in its cell. */
  getDayProps(date: Date): WeiDOMProps;
}

// Plain date arithmetic on the local calendar: a day is a `Date` at the start of that day.

/**
 * The start of a day. `Date` reads a year below 100 as 19xx; a calendar means the year it says.
 * Days and months past the end roll over, as `Date` rolls them.
 */
function makeDay(year: number, month: number, day: number): Date {
  const date = new Date(year, month, day);
  if (year >= 0 && year < 100) date.setFullYear(year, month, day);
  return date;
}

function addDays(date: Date, days: number): Date {
  return makeDay(date.getFullYear(), date.getMonth(), date.getDate() + days);
}

function daysInMonth(year: number, month: number): number {
  return makeDay(year, month + 1, 0).getDate();
}

/** The same day some months on; a month without that day gives its last. */
function addMonths(date: Date, months: number): Date {
  const first = makeDay(date.getFullYear(), date.getMonth() + months, 1);
  const year = first.getFullYear();
  const month = first.getMonth();
  return makeDay(year, month, Math.min(date.getDate(), daysInMonth(year, month)));
}

/** A day as `YYYY-MM-DD`: how the grid marks its days, so that one can be found again. */
function dayKey(date: Date): string {
  const pad = (value: number, size: number) => String(value).padStart(size, "0");
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}-${pad(date.getDate(), 2)}`;
}

/** A weekday's short name when the locale cannot be read. */
const FALLBACK_WEEKDAYS = ["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"] as const;

/** 1 January 2023 was a Sunday: the days after it name the weekdays in order. */
const SUNDAY = { year: 2023, month: 0, day: 1 } as const;

/** What the keys read off a key event besides the key, structurally. */
interface KeyFields {
  shiftKey?: unknown;
}

export function createCalendarController(options: CalendarOptions): CalendarController {
  const ids = createIds("calendar", options.id);
  const mode = () => live(options.mode ?? "single");
  const byMonth = () => live(options.granularity ?? "day") === "month";
  // What the grid holds: days, or months by their first day.
  const dayOf = (date: Date) =>
    makeDay(date.getFullYear(), date.getMonth(), byMonth() ? 1 : date.getDate());
  const step = (date: Date, by: number) => (byMonth() ? addMonths(date, by) : addDays(date, by));
  const compare = (a: Date, b: Date) => compareDays(dayOf(a), dayOf(b));
  const isSame = (a: Date | null, b: Date | null) =>
    a === null || b === null ? a === b : compare(a, b) === 0;
  const disabled = () => live(options.disabled ?? false);
  const firstDayOfWeek = () => live(options.firstDayOfWeek ?? 0);
  const text = localizedStrings(calendarStrings, options);
  const locale = text.locale;
  const today = () => options.today?.() ?? new Date();

  const initial = dayOf(
    options.value?.() ?? options.defaultValue ?? options.range?.()?.[0] ?? today(),
  );
  const store = createStore<CalendarState>({
    year: initial.getFullYear(),
    month: initial.getMonth(),
    focused: initial,
    focusPending: options.autoFocus === true,
    value: options.defaultValue ?? null,
    range: [null, null],
    anchor: null,
  });
  // The focus `autoFocus` asks for is the mount's, not the user's: it does not scroll the page,
  // which may not even have placed the calendar yet (a popup is positioned after it renders).
  let mounting = options.autoFocus === true;

  const update = (patch: Partial<CalendarState>) => updateStore(store, patch);

  const getValue = () => {
    const held = options.value?.();
    return held === undefined ? store.getState().value : held;
  };
  const getRange = () => options.range?.() ?? store.getState().range;

  const isDayDisabled = (date: Date) => {
    if (disabled()) return true;
    const min = live(options.min);
    if (min !== undefined && compare(date, min) < 0) return true;
    const max = live(options.max);
    if (max !== undefined && compare(date, max) > 0) return true;
    return options.isDateDisabled?.(date) === true;
  };

  /**
   * The day that takes focus from the keyboard: the focused one, or, when that one is ruled out,
   * the first day of the month on show that is not — so that the grid can always be tabbed into.
   */
  const tabStop = (): Date | undefined => {
    const { focused, year, month } = store.getState();
    if (!isDayDisabled(focused)) return focused;
    if (byMonth())
      return Array.from({ length: 12 }, (_, at) => makeDay(year, at, 1)).find(
        (first) => !isDayDisabled(first),
      );
    for (let day = 1; day <= daysInMonth(year, month); day++) {
      const date = makeDay(year, month, day);
      if (!isDayDisabled(date)) return date;
    }
    return undefined;
  };

  const showMonth = (year: number, month: number) => {
    const first = makeDay(year, month, 1);
    const shownYear = first.getFullYear();
    const shownMonth = first.getMonth();
    const { focused } = store.getState();
    const day = Math.min(focused.getDate(), daysInMonth(shownYear, shownMonth));
    update({ year: shownYear, month: shownMonth, focused: makeDay(shownYear, shownMonth, day) });
  };

  /** The owner's date the calendar last followed (by the day), or showed first. */
  let followed = options.value?.() ?? null;
  const followValue = (given?: Date | null) => {
    const held = given !== undefined ? given : (options.value?.() ?? null);
    const same = held === null ? followed === null : followed !== null && isSame(held, followed);
    followed = held;
    if (same || held === null) return;
    const day = dayOf(held);
    update({ focused: day, year: day.getFullYear(), month: day.getMonth() });
  };

  const focusDay = (date: Date) => {
    const day = dayOf(date);
    update({ focused: day, year: day.getFullYear(), month: day.getMonth(), focusPending: true });
  };

  const select = (date: Date) => {
    if (isDayDisabled(date)) return;
    const day = dayOf(date);
    if (mode() === "single") {
      update(options.value?.() === undefined ? { value: day, focused: day } : { focused: day });
      options.onValueChange?.(day);
      return;
    }
    const [start, end] = getRange();
    // A span begun by its owner — a start and no end yet — is completed by this choice.
    const anchor = store.getState().anchor ?? (start !== null && end === null ? start : null);
    if (anchor === null) {
      const open = live(options.openEnded ?? false);
      const begun: CalendarRange = [day, null];
      update({
        anchor: day,
        focused: day,
        ...(open && options.range?.() === undefined ? { range: begun } : {}),
      });
      if (open) options.onRangeChange?.(begun);
      return;
    }
    const span: readonly [Date, Date] = compare(anchor, day) <= 0 ? [anchor, day] : [day, anchor];
    update(
      options.range?.() === undefined
        ? { anchor: null, focused: day, range: span }
        : { anchor: null, focused: day },
    );
    options.onRangeChange?.([span[0], span[1]]);
  };

  /**
   * The nearest day that can be chosen, walking from `start` by `step` days: past the bounds, past
   * `stop`, or a year on, there is none.
   */
  const seek = (start: Date, by: number, stop?: Date): Date | null => {
    const min = live(options.min);
    const max = live(options.max);
    for (let day = start, walked = 0; walked <= 366; day = step(day, by)) {
      if (stop !== undefined && isSame(day, stop)) return null;
      if (!isDayDisabled(day)) return day;
      if (by > 0 && max !== undefined && compare(day, max) > 0) return null;
      if (by < 0 && min !== undefined && compare(day, min) < 0) return null;
      walked += Math.abs(by);
    }
    return null;
  };

  /** Where a key sends focus among the months, three to a row. */
  const monthTarget = (event: WeiUIEvent, from: Date, left: () => number) => {
    const column = from.getMonth() % 3;
    const moves: Readonly<Record<string, () => Date | null>> = {
      ArrowLeft: () => seek(addMonths(from, left()), left()),
      ArrowRight: () => seek(addMonths(from, -left()), -left()),
      ArrowUp: () => seek(addMonths(from, -3), -3),
      ArrowDown: () => seek(addMonths(from, 3), 3),
      Home: () => seek(addMonths(from, -column), 1, from),
      End: () => seek(addMonths(from, 2 - column), -1, from),
      PageUp: () => seek(addMonths(from, -12), -1),
      PageDown: () => seek(addMonths(from, 12), 1),
    };
    return moves[event.key ?? ""]?.();
  };

  /**
   * Where a key sends focus from `from`: a day; `null` for a key of the grid's that finds no day to
   * go to; `undefined` for a key that is not the grid's.
   */
  const keyTarget = (event: WeiUIEvent, from: Date): Date | null | undefined => {
    // The way the left arrow goes: a day back, or, right to left, a day on.
    const left = () => (options.direction?.(event.currentTarget) === "rtl" ? 1 : -1);
    if (byMonth()) return monthTarget(event, from, left);
    const weekStart = addDays(from, -((from.getDay() - firstDayOfWeek() + 7) % 7));
    const months = (event as WeiUIEvent & KeyFields).shiftKey === true ? 12 : 1;
    switch (event.key) {
      case "ArrowLeft":
        return seek(addDays(from, left()), left());
      case "ArrowRight":
        return seek(addDays(from, -left()), -left());
      case "ArrowUp":
        return seek(addDays(from, -7), -7);
      case "ArrowDown":
        return seek(addDays(from, 7), 7);
      // The start and the end of the week: the nearest day that can be chosen on the way back.
      case "Home":
        return seek(weekStart, 1, from);
      case "End":
        return seek(addDays(weekStart, 6), -1, from);
      // A month, or with Shift a year, back or on.
      case "PageUp":
        return seek(addMonths(from, -months), -1);
      case "PageDown":
        return seek(addMonths(from, months), 1);
      default:
        return undefined;
    }
  };

  // The days' formatter, used 42 times a render, is made when first needed, and again only for
  // another locale.
  let dayFormat: { key: string; format: Intl.DateTimeFormat } | undefined;
  const dayLabel = (date: Date) => {
    const current = locale();
    const months = byMonth();
    const key = `${current} ${months}`;
    if (dayFormat?.key !== key)
      dayFormat = {
        key,
        format: new Intl.DateTimeFormat(current, {
          month: "long",
          year: "numeric",
          ...(months ? {} : { weekday: "long", day: "numeric" }),
        }),
      };
    return dayFormat.format.format(date);
  };

  const weekdayNames = (): readonly string[] => {
    try {
      const format = new Intl.DateTimeFormat(locale(), { weekday: "short" });
      return FALLBACK_WEEKDAYS.map((_, day) =>
        format.format(makeDay(SUNDAY.year, SUNDAY.month, SUNDAY.day + day)),
      );
    } catch {
      return FALLBACK_WEEKDAYS;
    }
  };

  const getMonthLabel = () => {
    const { year, month } = store.getState();
    return makeDay(year, month, 1).toLocaleDateString(locale(), {
      year: "numeric",
      ...(byMonth() ? {} : { month: "long" }),
    });
  };

  const getDayState = (date: Date): CalendarDayState => {
    const { year, month } = store.getState();
    const [start, end] = mode() === "range" ? getRange() : [null, null];
    const value = mode() === "single" ? getValue() : null;
    const rangeStart = start !== null && isSame(date, start);
    const rangeEnd = end !== null && isSame(date, end);
    const stop = tabStop();
    return {
      today: isSame(date, today()),
      selected: (value !== null && isSame(date, value)) || rangeStart || rangeEnd,
      outside: date.getFullYear() !== year || (!byMonth() && date.getMonth() !== month),
      disabled: isDayDisabled(date),
      // A span with one end goes on for ever the other way, where there are such.
      inRange:
        (live(options.openEnded ?? false)
          ? start !== null || end !== null
          : start !== null && end !== null) &&
        (start === null || compare(date, start) >= 0) &&
        (end === null || compare(date, end) <= 0),
      rangeStart,
      rangeEnd,
      focused: stop !== undefined && isSame(date, stop),
    };
  };

  /** The number a select's change asks for, read off the select. */
  const chosenNumber = (event: WeiUIEvent): number | undefined => {
    const text = fieldValue(event.currentTarget)?.trim() ?? "";
    // An empty choice is no number, though `Number("")` would make it 0.
    const chosen = text === "" ? Number.NaN : Number(text);
    return Number.isInteger(chosen) ? chosen : undefined;
  };

  // A disabled calendar is not turned to another month either.
  const trigger = (part: string, label: string, act: () => void): WeiDOMProps => ({
    attributes: {
      ...semanticPart("calendar", part),
      type: "button",
      "aria-label": label,
      disabled: disabled() || undefined,
    },
    listeners: {
      click: () => {
        if (!disabled()) act();
      },
    },
  });

  const showPreviousMonth = () => {
    const { year, month } = store.getState();
    showMonth(year, month - (byMonth() ? 12 : 1));
  };
  const showNextMonth = () => {
    const { year, month } = store.getState();
    showMonth(year, month + (byMonth() ? 12 : 1));
  };

  return {
    ...baseController(store),
    getValue,
    getRange,
    getWeeks: () => {
      const { year, month } = store.getState();
      if (byMonth())
        return Array.from({ length: 4 }, (_, row) => ({
          key: dayKey(makeDay(year, row * 3, 1)),
          days: Array.from({ length: 3 }, (_, column) => makeDay(year, row * 3 + column, 1)),
        }));
      const offset = (makeDay(year, month, 1).getDay() - firstDayOfWeek() + 7) % 7;
      return Array.from({ length: 6 }, (_, row) => {
        const first = 1 - offset + row * 7;
        return {
          key: dayKey(makeDay(year, month, first)),
          days: Array.from({ length: 7 }, (_, column) => makeDay(year, month, first + column)),
        };
      });
    },
    getWeekdays: () => {
      if (byMonth()) return [];
      const names = weekdayNames();
      return Array.from({ length: 7 }, (_, column) => {
        const day = ((firstDayOfWeek() + column) % 7) as CalendarWeekday;
        return { day, label: names[day] ?? FALLBACK_WEEKDAYS[day] };
      });
    },
    getMonthLabel,
    getMonthOptions: () => {
      const { year } = store.getState();
      return Array.from({ length: 12 }, (_, month) => ({
        month,
        label: makeDay(year, month, 1).toLocaleDateString(locale(), { month: "long" }),
      }));
    },
    getYearOptions: () => {
      const { year } = store.getState();
      const [first, last] = live(options.yearRange) ?? [
        live(options.min)?.getFullYear() ?? year - 50,
        live(options.max)?.getFullYear() ?? year + 50,
      ];
      return yearsNear(year, first, last);
    },
    getDayLabel: (date) =>
      byMonth() ? date.toLocaleDateString(locale(), { month: "short" }) : String(date.getDate()),
    getDayState,
    isDayDisabled,
    select,
    showMonth,
    showPreviousMonth,
    showNextMonth,
    focusDay,
    followValue,
    applyFocus: (element) => {
      if (!store.getState().focusPending) return;
      const quiet = mounting;
      mounting = false;
      update({ focusPending: false });
      const root = isPartElement(element)
        ? element.closest(partSelector("calendar", "root"))
        : undefined;
      const stop = tabStop();
      if (!isPartElement(root) || stop === undefined) return;
      const [day] = ownParts(root, "calendar", "day", `[data-date="${dayKey(stop)}"]`);
      day?.focus(quiet ? { preventScroll: true } : undefined);
    },
    getRootProps: () => ({
      attributes: {
        ...semanticPart("calendar", "root", { disabled: disabled() }),
        id: ids.root,
        role: "group",
        "aria-label": live(options.label) || text.strings().label,
      },
    }),
    getHeaderProps: () => ({ attributes: semanticPart("calendar", "header") }),
    getPreviousTriggerProps: () =>
      trigger(
        "previousTrigger",
        text.strings()[byMonth() ? "previousYear" : "previousMonth"],
        showPreviousMonth,
      ),
    getNextTriggerProps: () =>
      trigger("nextTrigger", text.strings()[byMonth() ? "nextYear" : "nextMonth"], showNextMonth),
    getTitleProps: () => ({
      attributes: {
        ...semanticPart("calendar", "title"),
        id: ids.part("title"),
        // On the page from the first month on, it says each month the buttons turn to.
        "aria-live": "polite",
      },
    }),
    getMonthSelectProps: () => ({
      attributes: {
        ...semanticPart("calendar", "monthSelect"),
        "aria-label": text.strings().selectMonth,
        value: store.getState().month,
        disabled: disabled() || undefined,
      },
      listeners: {
        change: (event) => {
          if (disabled()) return;
          const month = chosenNumber(event);
          if (month !== undefined) showMonth(store.getState().year, month);
        },
      },
    }),
    getYearSelectProps: () => ({
      attributes: {
        ...semanticPart("calendar", "yearSelect"),
        "aria-label": text.strings().selectYear,
        value: store.getState().year,
        disabled: disabled() || undefined,
      },
      listeners: {
        change: (event) => {
          if (disabled()) return;
          const year = chosenNumber(event);
          if (year !== undefined) showMonth(year, store.getState().month);
        },
      },
    }),
    getGridProps: () => ({
      attributes: {
        ...semanticPart("calendar", "grid"),
        role: "grid",
        "data-granularity": byMonth() ? "month" : undefined,
        ...(live(options.monthChoice ?? false)
          ? { "aria-label": getMonthLabel() }
          : { "aria-labelledby": ids.part("title") }),
      },
    }),
    getWeekdayProps: (weekday) => ({
      attributes: { ...semanticPart("calendar", "weekday"), scope: "col", abbr: weekday.label },
    }),
    getCellProps: (date) => {
      const day = getDayState(date);
      return {
        attributes: {
          ...semanticPart("calendar", "cell"),
          role: "gridcell",
          "aria-selected": day.selected,
          "aria-disabled": day.disabled || undefined,
        },
      };
    },
    getDayProps: (date) => {
      const day = getDayState(date);
      return {
        attributes: {
          ...semanticPart("calendar", "day"),
          type: "button",
          disabled: day.disabled,
          tabindex: day.focused ? 0 : -1,
          "aria-label": dayLabel(date),
          "aria-current": day.today ? "date" : undefined,
          "data-date": dayKey(date),
          // "true", not semanticPart's empty value: these attributes' values are part of the contract.
          "data-selected": day.selected ? "" : undefined,
          "data-today": day.today ? "" : undefined,
          "data-disabled": day.disabled ? "" : undefined,
          "data-in-range": day.inRange ? "" : undefined,
          "data-outside": day.outside ? "" : undefined,
          "data-range-start": day.rangeStart ? "" : undefined,
          "data-range-end": day.rangeEnd ? "" : undefined,
        },
        listeners: {
          click: () => select(date),
          keydown: (event) => {
            const target = keyTarget(event, date);
            if (target === undefined) return;
            // The grid's own keys never scroll the page, even when there is no day to go to.
            prevent(event);
            if (target !== null) focusDay(target);
          },
          // Focus that arrives by a click or by Tab takes the tab stop along.
          focus: () => {
            if (!isSame(store.getState().focused, date)) update({ focused: dayOf(date) });
          },
        },
      };
    },
  };
}
