import { describe, expect, it, vi } from "vitest";
import {
  type CalendarOptions,
  createCalendarController,
  type PartElement,
  partSelector,
} from "../index";

function calendar(options: Partial<CalendarOptions> = {}) {
  return createCalendarController({ id: "c", ...options });
}

const day = (year: number, month: number, date: number) => new Date(year, month, date);

/** A key pressed on a day's button. */
function press(
  controller: ReturnType<typeof calendar>,
  key: string,
  on: Date,
  extra: { shiftKey?: boolean; currentTarget?: unknown } = {},
) {
  const event = { key, preventDefault: vi.fn(), ...extra };
  controller.getDayProps(on).listeners?.keydown?.(event);
  return event;
}

/** The day the tab stop is on, as `YYYY-MM-DD`. */
function tabStop(controller: ReturnType<typeof calendar>): string | undefined {
  const days = controller.getWeeks().flatMap((week) => week.days);
  const stops = days.filter((date) => controller.getDayProps(date).attributes?.tabindex === 0);
  expect(stops.length).toBeLessThanOrEqual(1);
  const [stop] = stops;
  return stop === undefined
    ? undefined
    : String(controller.getDayProps(stop).attributes?.["data-date"]);
}

/** A page of one calendar, as far as the controller reads it: the root and its day buttons. */
function page(dates: readonly string[]) {
  const asked: string[] = [];
  const root: PartElement = {
    focus: vi.fn(),
    closest: () => root,
    querySelectorAll: (selector) => {
      asked.push(selector);
      return buttons.filter((button) => selector.includes(`"${button.date}"`));
    },
  };
  const buttons = dates.map((date) => ({
    date,
    focus: vi.fn(),
    closest: () => root,
    querySelectorAll: () => [],
  }));
  const grid: PartElement = { focus: vi.fn(), closest: () => root, querySelectorAll: () => [] };
  return { root, grid, buttons, asked };
}

describe("calendar: the month on show", () => {
  it("lays out six weeks from the first day of the week, the days around the month included", () => {
    const sunday = calendar({ defaultValue: day(2025, 0, 15) });
    const weeks = sunday.getWeeks();
    expect(weeks).toHaveLength(6);
    expect(weeks.every((week) => week.days.length === 7)).toBe(true);
    expect(weeks[0]?.key).toBe("2024-12-29");
    expect(weeks[5]?.days[6]?.getDate()).toBe(8);
    expect(sunday.getDayState(day(2024, 11, 31)).outside).toBe(true);
    expect(sunday.getDayState(day(2025, 0, 31)).outside).toBe(false);

    const monday = calendar({ defaultValue: day(2025, 0, 15), firstDayOfWeek: 1 });
    expect(monday.getWeeks()[0]?.key).toBe("2024-12-30");
  });

  it("names the month and the weekdays in the locale, from the first day of the week", () => {
    const english = calendar({ defaultValue: day(2025, 0, 15), firstDayOfWeek: 1 });
    expect(english.getMonthLabel()).toBe("January 2025");
    expect(english.getWeekdays().map((weekday) => weekday.label)).toEqual([
      "Mon",
      "Tue",
      "Wed",
      "Thu",
      "Fri",
      "Sat",
      "Sun",
    ]);
    expect(english.getWeekdays()[6]?.day).toBe(0);

    let locale = "fr-FR";
    const french = calendar({ defaultValue: day(2025, 0, 15), locale: () => locale });
    expect(french.getMonthLabel()).toMatch(/janvier/);
    expect(french.getMonthOptions()[1]?.label).toMatch(/février/);
    locale = "en-US";
    expect(french.getMonthLabel()).toBe("January 2025");
  });

  it("names the weekdays plainly when the locale cannot be read", () => {
    const controller = calendar({ locale: "not a locale!" });
    expect(controller.getWeekdays().map((weekday) => weekday.label)).toEqual([
      "Su",
      "Mo",
      "Tu",
      "We",
      "Th",
      "Fr",
      "Sa",
    ]);
  });

  it("opens on the chosen day, else the span's start, else today, read when it is made", () => {
    expect(calendar({ value: () => day(2025, 5, 20) }).getState()).toMatchObject({
      year: 2025,
      month: 5,
    });
    expect(calendar({ range: () => [day(2024, 2, 3), null] }).getState().month).toBe(2);
    const today = vi.fn(() => day(2030, 7, 9));
    const controller = calendar({ today });
    expect(controller.getState()).toMatchObject({ year: 2030, month: 7 });
    expect(tabStop(controller)).toBe("2030-08-09");
  });

  it("moves a month at a time across the years, the focused day along", () => {
    const controller = calendar({ defaultValue: day(2025, 0, 31) });
    controller.showPreviousMonth();
    expect(controller.getMonthLabel()).toBe("December 2024");
    controller.showNextMonth();
    controller.showNextMonth();
    expect(controller.getState()).toMatchObject({ year: 2025, month: 1 });
    // February has no 31st: its last day takes the tab stop.
    expect(tabStop(controller)).toBe("2025-02-28");

    const previous = controller.getPreviousTriggerProps();
    expect(previous.attributes).toMatchObject({ type: "button", "aria-label": "Previous month" });
    previous.listeners?.click?.({});
    expect(controller.getState().month).toBe(0);
    controller.getNextTriggerProps().listeners?.click?.({});
    expect(controller.getState().month).toBe(1);
  });

  it("takes the month and the year the header's choices ask for", () => {
    const controller = calendar({ defaultValue: day(2025, 5, 1) });
    controller.getMonthSelectProps().listeners?.change?.({ currentTarget: { value: "0" } });
    controller.getYearSelectProps().listeners?.change?.({ currentTarget: { value: "2024" } });
    expect(controller.getState()).toMatchObject({ year: 2024, month: 0 });
    expect(controller.getMonthSelectProps().attributes).toMatchObject({
      value: 0,
      "aria-label": "Select month",
    });
    expect(controller.getYearSelectProps().attributes).toMatchObject({ value: 2024 });
    controller.getYearSelectProps().listeners?.change?.({ currentTarget: { value: "" } });
    expect(controller.getState().year).toBe(2024);

    expect(controller.getYearOptions()).toHaveLength(101);
    expect(controller.getYearOptions()[0]).toBe(1974);
    expect(calendar({ yearRange: [2020, 2022] }).getYearOptions()).toEqual([2020, 2021, 2022]);
  });
});

describe("calendar: choosing a day", () => {
  it("holds the choice itself by default, and reports it", () => {
    const onValueChange = vi.fn();
    const controller = calendar({ defaultValue: day(2025, 0, 1), onValueChange });
    controller.getDayProps(day(2025, 0, 10)).listeners?.click?.({});
    expect(onValueChange).toHaveBeenLastCalledWith(day(2025, 0, 10));
    expect(controller.getValue()).toEqual(day(2025, 0, 10));
    expect(controller.getDayState(day(2025, 0, 10)).selected).toBe(true);
    expect(controller.getDayState(day(2025, 0, 1)).selected).toBe(false);
    expect(tabStop(controller)).toBe("2025-01-10");
  });

  it("shows the owner's day and only asks, when the owner holds it", () => {
    let held: Date | null = day(2025, 0, 1);
    const onValueChange = vi.fn();
    const controller = calendar({ value: () => held, onValueChange });
    controller.select(day(2025, 0, 10));
    expect(onValueChange).toHaveBeenLastCalledWith(day(2025, 0, 10));
    expect(controller.getValue()).toEqual(day(2025, 0, 1));
    expect(controller.getDayState(day(2025, 0, 10)).selected).toBe(false);
    held = null;
    expect(controller.getValue()).toBeNull();
    expect(controller.getDayState(day(2025, 0, 1)).selected).toBe(false);
  });

  it("chooses no day that is ruled out", () => {
    const onValueChange = vi.fn();
    const controller = calendar({
      defaultValue: day(2025, 0, 15),
      min: day(2025, 0, 10),
      onValueChange,
    });
    controller.getDayProps(day(2025, 0, 5)).listeners?.click?.({});
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("chooses a span by its two ends, in either order, and reports it whole", () => {
    const onRangeChange = vi.fn();
    const controller = calendar({ mode: "range", defaultValue: day(2025, 0, 1), onRangeChange });
    controller.select(day(2025, 0, 10));
    expect(onRangeChange).not.toHaveBeenCalled();
    controller.select(day(2025, 0, 5));
    expect(onRangeChange).toHaveBeenLastCalledWith([day(2025, 0, 5), day(2025, 0, 10)]);
    expect(controller.getRange()).toEqual([day(2025, 0, 5), day(2025, 0, 10)]);
    // In range mode, the span is the selection; the single day given at first is not.
    expect(controller.getDayState(day(2025, 0, 1)).selected).toBe(false);
    expect(controller.getDayState(day(2025, 0, 7))).toMatchObject({
      inRange: true,
      selected: false,
    });
    expect(controller.getDayState(day(2025, 0, 5))).toMatchObject({
      rangeStart: true,
      selected: true,
      inRange: true,
    });

    // A complete span gives way to a new one.
    controller.select(day(2025, 0, 20));
    expect(onRangeChange).toHaveBeenCalledTimes(1);
    controller.select(day(2025, 0, 22));
    expect(onRangeChange).toHaveBeenLastCalledWith([day(2025, 0, 20), day(2025, 0, 22)]);
  });

  it("completes a span its owner began, and only asks, when the owner holds the span", () => {
    const onRangeChange = vi.fn();
    const controller = calendar({
      mode: "range",
      range: () => [day(2025, 0, 5), null],
      onRangeChange,
    });
    controller.select(day(2025, 0, 9));
    expect(onRangeChange).toHaveBeenLastCalledWith([day(2025, 0, 5), day(2025, 0, 9)]);
    expect(controller.getRange()).toEqual([day(2025, 0, 5), null]);
    expect(controller.getState().range).toEqual([null, null]);
  });
});

describe("calendar: days ruled out", () => {
  it("counts the bounds by the day, whatever their time of day", () => {
    const controller = calendar({
      min: new Date(2025, 0, 10, 15, 30),
      max: new Date(2025, 0, 20, 0, 0),
    });
    expect(controller.isDayDisabled(day(2025, 0, 9))).toBe(true);
    expect(controller.isDayDisabled(day(2025, 0, 10))).toBe(false);
    expect(controller.isDayDisabled(day(2025, 0, 20))).toBe(false);
    expect(controller.isDayDisabled(day(2025, 0, 21))).toBe(true);
  });

  it("asks the owner's rule, and rules out every day while disabled", () => {
    let off = false;
    const isDateDisabled = (date: Date) => date.getDay() === 0;
    const controller = calendar({ isDateDisabled, disabled: () => off });
    expect(controller.isDayDisabled(day(2025, 0, 5))).toBe(true);
    expect(controller.isDayDisabled(day(2025, 0, 6))).toBe(false);
    off = true;
    expect(controller.isDayDisabled(day(2025, 0, 6))).toBe(true);
    expect(controller.getRootProps().attributes).toMatchObject({ "data-disabled": "" });
  });

  it("turns no month while disabled: the month buttons and choices do nothing", () => {
    const controller = calendar({
      defaultValue: day(2025, 0, 15),
      disabled: true,
      monthChoice: true,
    });
    const month = () => controller.getState().month;
    for (const props of [controller.getPreviousTriggerProps(), controller.getNextTriggerProps()]) {
      expect(props.attributes).toMatchObject({ disabled: true });
      props.listeners?.click?.({});
    }
    controller.getMonthSelectProps().listeners?.change?.({ currentTarget: { value: "5" } });
    controller.getYearSelectProps().listeners?.change?.({ currentTarget: { value: "2030" } });
    expect(month()).toBe(0);
    expect(controller.getState().year).toBe(2025);
    expect(controller.getMonthSelectProps().attributes).toMatchObject({ disabled: true });
    const enabled = calendar({ defaultValue: day(2025, 0, 15) });
    expect(enabled.getNextTriggerProps().attributes?.disabled).toBeUndefined();
    enabled.getNextTriggerProps().listeners?.click?.({});
    expect(enabled.getState().month).toBe(1);
  });

  it("keeps the grid reachable: a focused day that is ruled out hands the tab stop on", () => {
    const controller = calendar({ defaultValue: day(2025, 0, 3), min: day(2025, 0, 6) });
    expect(tabStop(controller)).toBe("2025-01-06");
    expect(tabStop(calendar({ disabled: true }))).toBeUndefined();
  });
});

describe("calendar: keyboard", () => {
  it("moves by day and by week with the arrows, the month on show following", () => {
    const controller = calendar({ defaultValue: day(2025, 0, 15) });
    const right = press(controller, "ArrowRight", day(2025, 0, 15));
    expect(right.preventDefault).toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({ focusPending: true });
    expect(tabStop(controller)).toBe("2025-01-16");
    press(controller, "ArrowLeft", day(2025, 0, 16));
    press(controller, "ArrowDown", day(2025, 0, 15));
    expect(tabStop(controller)).toBe("2025-01-22");
    press(controller, "ArrowUp", day(2025, 0, 22));
    expect(tabStop(controller)).toBe("2025-01-15");

    press(controller, "ArrowDown", day(2025, 0, 29));
    expect(controller.getMonthLabel()).toBe("February 2025");
    expect(tabStop(controller)).toBe("2025-02-05");
  });

  it("goes to the start and the end of the week, as the week is laid out", () => {
    const sunday = calendar({ defaultValue: day(2025, 0, 15) });
    press(sunday, "Home", day(2025, 0, 15));
    expect(tabStop(sunday)).toBe("2025-01-12");
    press(sunday, "End", day(2025, 0, 12));
    expect(tabStop(sunday)).toBe("2025-01-18");

    const monday = calendar({ defaultValue: day(2025, 0, 15), firstDayOfWeek: 1 });
    press(monday, "Home", day(2025, 0, 15));
    expect(tabStop(monday)).toBe("2025-01-13");
  });

  it("goes a month back or on with Page Up and Down, a year with Shift", () => {
    const controller = calendar({ defaultValue: day(2025, 0, 31) });
    press(controller, "PageDown", day(2025, 0, 31));
    // February has no 31st: its last day.
    expect(tabStop(controller)).toBe("2025-02-28");
    press(controller, "PageUp", day(2025, 1, 28));
    expect(tabStop(controller)).toBe("2025-01-28");
    press(controller, "PageDown", day(2025, 0, 28), { shiftKey: true });
    expect(tabStop(controller)).toBe("2026-01-28");
    press(controller, "PageUp", day(2026, 0, 28), { shiftKey: true });
    expect(controller.getMonthLabel()).toBe("January 2025");
  });

  it("passes over days that are ruled out, and stays where there is none to go to", () => {
    const weekdays = calendar({
      defaultValue: day(2025, 0, 10),
      isDateDisabled: (date) => date.getDay() === 0 || date.getDay() === 6,
      max: day(2025, 0, 31),
    });
    // Friday the 10th: the weekend is passed over.
    press(weekdays, "ArrowRight", day(2025, 0, 10));
    expect(tabStop(weekdays)).toBe("2025-01-13");
    // Home goes to Sunday, ruled out: the first day after it that is not.
    press(weekdays, "Home", day(2025, 0, 15));
    expect(tabStop(weekdays)).toBe("2025-01-13");

    // Friday the 31st is the last day: nothing beyond it.
    weekdays.focusDay(day(2025, 0, 31));
    const stuck = press(weekdays, "ArrowRight", day(2025, 0, 31));
    expect(stuck.preventDefault).toHaveBeenCalled();
    expect(tabStop(weekdays)).toBe("2025-01-31");
  });

  it("mirrors the left and right arrows right to left", () => {
    const controller = calendar({ defaultValue: day(2025, 0, 15), direction: () => "rtl" });
    press(controller, "ArrowRight", day(2025, 0, 15));
    expect(tabStop(controller)).toBe("2025-01-14");
    press(controller, "ArrowLeft", day(2025, 0, 14));
    expect(tabStop(controller)).toBe("2025-01-15");
  });

  it("leaves other keys alone", () => {
    const controller = calendar({ defaultValue: day(2025, 0, 15) });
    for (const key of ["Enter", " ", "Tab", "a"]) {
      expect(press(controller, key, day(2025, 0, 15)).preventDefault).not.toHaveBeenCalled();
    }
    expect(controller.getState().focusPending).toBe(false);
  });

  it("puts focus on the day once it is rendered, in its own calendar only", () => {
    const controller = calendar({ defaultValue: day(2025, 0, 31) });
    press(controller, "ArrowRight", day(2025, 0, 31));
    const { grid, buttons, asked } = page(["2025-01-31", "2025-02-01"]);
    controller.applyFocus(grid);
    expect(asked).toEqual([`${partSelector("calendar", "day")}[data-date="2025-02-01"]`]);
    expect(buttons[1]?.focus).toHaveBeenCalledWith(undefined);
    expect(buttons[0]?.focus).not.toHaveBeenCalled();
    expect(controller.getState().focusPending).toBe(false);

    // Nothing pending: nothing to do.
    controller.applyFocus(grid);
    expect(buttons[1]?.focus).toHaveBeenCalledTimes(1);
  });

  it("focuses the day it opens on, without scrolling, when it is to take focus at once", () => {
    const controller = calendar({ defaultValue: day(2025, 0, 15), autoFocus: true });
    expect(controller.getState().focusPending).toBe(true);
    const { root, buttons } = page(["2025-01-15"]);
    controller.applyFocus(root);
    expect(buttons[0]?.focus).toHaveBeenCalledWith({ preventScroll: true });
  });

  it("takes the tab stop along to a day that gets focus another way", () => {
    const controller = calendar({ defaultValue: day(2025, 0, 15) });
    controller.getDayProps(day(2025, 0, 20)).listeners?.focus?.({});
    expect(tabStop(controller)).toBe("2025-01-20");
    expect(controller.getState().focusPending).toBe(false);
  });
});

describe("calendar: ARIA and data", () => {
  it("is a named group around a grid, named by its title", () => {
    const controller = calendar();
    expect(controller.getRootProps().attributes).toMatchObject({
      id: "c",
      role: "group",
      "aria-label": "Calendar",
      "data-wui-component": "calendar",
      "data-part": "root",
    });
    expect(calendar({ label: "Due date" }).getRootProps().attributes).toMatchObject({
      "aria-label": "Due date",
    });
    const title = controller.getTitleProps().attributes;
    expect(controller.getGridProps().attributes).toMatchObject({
      role: "grid",
      "aria-labelledby": title?.id,
    });
    // The month shown is said as it turns, as the APG date picker's heading is.
    expect(title).toMatchObject({ "aria-live": "polite" });
  });

  it("names the grid by the month itself where the header offers choices instead of a title", () => {
    const controller = calendar({ defaultValue: day(2025, 5, 1), monthChoice: true });
    const grid = controller.getGridProps().attributes;
    expect(grid).toMatchObject({ "aria-label": "June 2025" });
    expect(grid).not.toHaveProperty("aria-labelledby");
  });

  it("puts the selection on the cell, and the name, the state and the tab stop on its button", () => {
    const controller = calendar({
      value: () => day(2025, 0, 15),
      min: day(2025, 0, 10),
      today: () => new Date(2025, 0, 20, 9, 30),
    });
    expect(controller.getCellProps(day(2025, 0, 15)).attributes).toMatchObject({
      role: "gridcell",
      "aria-selected": true,
    });
    expect(controller.getCellProps(day(2025, 0, 16)).attributes).toMatchObject({
      "aria-selected": false,
    });
    expect(controller.getCellProps(day(2025, 0, 5)).attributes).toMatchObject({
      "aria-disabled": true,
    });

    expect(controller.getDayProps(day(2025, 0, 15)).attributes).toMatchObject({
      type: "button",
      "aria-label": "Wednesday, January 15, 2025",
      tabindex: 0,
      "data-selected": "",
      "data-date": "2025-01-15",
    });
    expect(controller.getDayProps(day(2025, 0, 20)).attributes).toMatchObject({
      "aria-current": "date",
      "data-today": "",
      tabindex: -1,
    });
    expect(controller.getDayProps(day(2025, 0, 5)).attributes).toMatchObject({
      disabled: true,
      "data-disabled": "",
    });
    expect(controller.getDayProps(day(2025, 1, 1)).attributes).toMatchObject({
      "data-outside": "",
    });
  });

  it("marks the span's ends and the days within", () => {
    const controller = calendar({
      mode: "range",
      range: () => [day(2025, 0, 5), day(2025, 0, 10)],
    });
    expect(controller.getDayProps(day(2025, 0, 5)).attributes).toMatchObject({
      "data-range-start": "",
      "data-in-range": "",
      "data-selected": "",
    });
    expect(controller.getDayProps(day(2025, 0, 10)).attributes).toMatchObject({
      "data-range-end": "",
    });
    expect(controller.getDayProps(day(2025, 0, 11)).attributes).not.toHaveProperty(
      "data-in-range",
      "true",
    );
  });

  it("heads each column with its weekday", () => {
    const controller = calendar();
    const [sunday] = controller.getWeekdays();
    expect(sunday && controller.getWeekdayProps(sunday).attributes).toMatchObject({
      scope: "col",
      abbr: "Sun",
    });
  });
});

describe("calendar: following the owner's date", () => {
  it("moves the tab stop and the month to a date the owner changed, and only then", () => {
    let held: Date | undefined = day(2025, 2, 14);
    const controller = calendar({ value: () => held });
    expect(tabStop(controller)).toBe("2025-03-14");
    // The keyboard moves the tab stop; the owner's unchanged date leaves it there.
    controller.focusDay(day(2025, 2, 16));
    controller.followValue();
    expect(tabStop(controller)).toBe("2025-03-16");
    // A date typed elsewhere, in another month: the calendar goes there.
    held = day(2025, 4, 20);
    controller.followValue();
    expect(controller.getState()).toMatchObject({ year: 2025, month: 4 });
    expect(tabStop(controller)).toBe("2025-05-20");
    // No date: nothing to follow.
    held = undefined;
    controller.followValue();
    expect(tabStop(controller)).toBe("2025-05-20");
  });

  it("follows the date a runtime hands over, as it would the owner's", () => {
    const controller = calendar({ defaultValue: day(2025, 2, 14) });
    controller.focusDay(day(2025, 2, 16));
    controller.followValue(null);
    expect(tabStop(controller)).toBe("2025-03-16");
    controller.followValue(day(2025, 6, 4));
    expect(controller.getState()).toMatchObject({ year: 2025, month: 6 });
    expect(tabStop(controller)).toBe("2025-07-04");
  });
});
