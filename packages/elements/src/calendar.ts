// Generated from packages/core/src/blueprint/components/calendar.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated d5d8d30a31491ecf
import {
  type CalendarGranularity,
  type CalendarMode,
  type CalendarRange,
  type CalendarWeekday,
  calendarStrings,
  readDirection,
} from "@weiui/core";
import { createCalendarController } from "@weiui/core/controllers";
import { days } from "./runtime/day.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { method } from "./runtime/expr.js";
import { focus } from "./runtime/focus.js";
import { it } from "./runtime/item.js";
import { binding, ch, mv, ov } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, list, lit, text } from "./runtime/render.js";
import { syncs } from "./runtime/syncs.js";

/** The events `<wui-calendar>` and its parts dispatch. */
export interface WuiCalendarEventMap extends HTMLElementEventMap {
  /** The value a user asked for. Cancelable: preventing it keeps the value as it was. */
  "value-change": CustomEvent<Date | null>;
}

/** Calendar's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "calendar",
  root: {
    n: "Calendar",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-calendar"]);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            {
              m: ["div", "header"],
              q: [
                ["button", "previousTrigger"],
                ["select", "monthSelect"],
                ["select", "yearSelect"],
                ["span", "title"],
                ["button", "nextTrigger"],
              ],
            },
            (node: Element) => {
              w(x, node, x.c.getHeaderProps?.(), ["wui-calendar__header"]);
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "3",
                { m: ["button", "previousTrigger"] },
                (node: Element) => {
                  w(x, node, x.c.getPreviousTriggerProps?.(), ["wui-calendar__nav"]);
                },
                (pl: Place) => {
                  lit(x, pl, "4", "‹");
                },
              );
              if (x.p("monthChoice")) {
                el(
                  x,
                  pl,
                  "6",
                  {
                    m: ["div"],
                    q: [
                      ["select", "monthSelect"],
                      ["select", "yearSelect"],
                    ],
                  },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-calendar__dropdowns"]);
                  },
                  (pl: Place) => {
                    if (!((x.p("granularity") as unknown) === "month")) {
                      el(
                        x,
                        pl,
                        "8",
                        { m: ["select", "monthSelect"] },
                        (node: Element) => {
                          w(x, node, x.c.getMonthSelectProps?.(), ["wui-calendar__select"]);
                        },
                        (pl: Place) => {
                          const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                            for (const v of list(of)) {
                              const x1 = x.at(
                                new Map<string, unknown>([...(x.i ?? []), ["option", v]]),
                              );
                              const k1 = JSON.stringify(
                                (it(x1, "option") as unknown as Dyn)?.month,
                              );
                              el(
                                x1,
                                pl,
                                `${k}.${k1}.10`,
                                { m: ["option"] },
                                (node: Element) => {
                                  w(x1, node, undefined, [], {
                                    a: { value: (it(x1, "option") as unknown as Dyn)?.month },
                                  });
                                },
                                (pl: Place) => {
                                  text(
                                    x1,
                                    pl,
                                    `${k}.${k1}.11`,
                                    (it(x1, "option") as unknown as Dyn)?.label,
                                  );
                                },
                              );
                            }
                          };
                          each1(x, pl, "9", x.c.getMonthOptions?.());
                        },
                      );
                    } else {
                      hide(x, [["select", "monthSelect"]]);
                    }
                    el(
                      x,
                      pl,
                      "12",
                      { m: ["select", "yearSelect"] },
                      (node: Element) => {
                        w(x, node, x.c.getYearSelectProps?.(), ["wui-calendar__select"]);
                      },
                      (pl: Place) => {
                        const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                          for (const v of list(of)) {
                            const x2 = x.at(
                              new Map<string, unknown>([...(x.i ?? []), ["year", v]]),
                            );
                            const k2 = JSON.stringify(it(x2, "year"));
                            el(
                              x2,
                              pl,
                              `${k}.${k2}.14`,
                              { m: ["option"] },
                              (node: Element) => {
                                w(x2, node, undefined, [], { a: { value: it(x2, "year") } });
                              },
                              (pl: Place) => {
                                text(x2, pl, `${k}.${k2}.15`, it(x2, "year"));
                              },
                            );
                          }
                        };
                        each2(x, pl, "13", x.c.getYearOptions?.());
                      },
                    );
                  },
                );
                hide(x, [["span", "title"]]);
              } else {
                el(
                  x,
                  pl,
                  "16",
                  { m: ["span", "title"] },
                  (node: Element) => {
                    w(x, node, x.c.getTitleProps?.(), ["wui-calendar__title"]);
                  },
                  (pl: Place) => {
                    text(x, pl, "17", x.c.getMonthLabel?.());
                  },
                );
                hide(x, [
                  ["select", "monthSelect"],
                  ["select", "yearSelect"],
                ]);
              }
              el(
                x,
                pl,
                "18",
                { m: ["button", "nextTrigger"] },
                (node: Element) => {
                  w(x, node, x.c.getNextTriggerProps?.(), ["wui-calendar__nav"]);
                },
                (pl: Place) => {
                  lit(x, pl, "19", "›");
                },
              );
            },
          );
          el(
            x,
            pl,
            "20",
            {
              m: ["table", "grid"],
              q: [
                ["th", "weekday"],
                ["td", "cell"],
                ["button", "day"],
              ],
              sl: ["day"],
            },
            (node: Element) => {
              w(x, node, x.c.getGridProps?.(), ["wui-calendar__grid"]);
            },
            (pl: Place) => {
              if (!((x.p("granularity") as unknown) === "month")) {
                el(
                  x,
                  pl,
                  "22",
                  { m: ["thead"], q: [["th", "weekday"]] },
                  undefined,
                  (pl: Place) => {
                    el(
                      x,
                      pl,
                      "23",
                      { m: ["tr"], q: [["th", "weekday"]] },
                      undefined,
                      (pl: Place) => {
                        const each3 = (x: X, pl: Place, k: string, of: unknown): void => {
                          for (const v of list(of)) {
                            const x3 = x.at(
                              new Map<string, unknown>([...(x.i ?? []), ["weekday", v]]),
                            );
                            const k3 = JSON.stringify((it(x3, "weekday") as unknown as Dyn)?.day);
                            el(
                              x3,
                              pl,
                              `${k}.${k3}.25`,
                              { m: ["th", "weekday"] },
                              (node: Element) => {
                                w(x3, node, x3.c.getWeekdayProps?.(it(x3, "weekday")), [
                                  "wui-calendar__weekday",
                                ]);
                              },
                              (pl: Place) => {
                                text(
                                  x3,
                                  pl,
                                  `${k}.${k3}.26`,
                                  (it(x3, "weekday") as unknown as Dyn)?.label,
                                );
                              },
                            );
                          }
                        };
                        each3(x, pl, "24", x.c.getWeekdays?.());
                      },
                    );
                  },
                );
              } else {
                hide(x, [["th", "weekday"]]);
              }
              el(
                x,
                pl,
                "27",
                {
                  m: ["tbody"],
                  q: [
                    ["td", "cell"],
                    ["button", "day"],
                  ],
                  sl: ["day"],
                },
                undefined,
                (pl: Place) => {
                  const each4 = (x: X, pl: Place, k: string, of: unknown): void => {
                    for (const v of list(of)) {
                      const x4 = x.at(new Map<string, unknown>([...(x.i ?? []), ["week", v]]));
                      const k4 = JSON.stringify((it(x4, "week") as unknown as Dyn)?.key);
                      el(
                        x4,
                        pl,
                        `${k}.${k4}.29`,
                        {
                          m: ["tr"],
                          q: [
                            ["td", "cell"],
                            ["button", "day"],
                          ],
                          sl: ["day"],
                        },
                        undefined,
                        (pl: Place) => {
                          const each5 = (x: X, pl: Place, k: string, of: unknown): void => {
                            for (const v of list(of)) {
                              const x5 = x.at(
                                new Map<string, unknown>([...(x.i ?? []), ["date", v]]),
                              );
                              const k5 = JSON.stringify(method(it(x5, "date"), "toISOString"));
                              el(
                                x5,
                                pl,
                                `${k}.${k5}.31`,
                                { m: ["td", "cell"], q: [["button", "day"]], sl: ["day"] },
                                (node: Element) => {
                                  w(x5, node, x5.c.getCellProps?.(it(x5, "date")), [
                                    "wui-calendar__day",
                                  ]);
                                },
                                (pl: Place) => {
                                  el(
                                    x5,
                                    pl,
                                    `${k}.${k5}.32`,
                                    { m: ["button", "day"], sl: ["day"] },
                                    (node: Element) => {
                                      w(x5, node, x5.c.getDayProps?.(it(x5, "date")), [
                                        "wui-calendar__day-btn",
                                      ]);
                                    },
                                    (pl: Place) => {
                                      text(
                                        x5,
                                        pl,
                                        `${k}.${k5}.34`,
                                        x5.c.getDayLabel?.(it(x5, "date")),
                                      );
                                    },
                                  );
                                },
                              );
                            }
                          };
                          each5(x4, pl, `${k}.${k4}.30`, (it(x4, "week") as unknown as Dyn)?.days);
                        },
                      );
                    }
                  };
                  each4(x, pl, "28", x.c.getWeeks?.());
                },
              );
            },
          );
        },
      );
    },
    p: {
      id: [2],
      mode: [2, "single"],
      granularity: [2, "day"],
      defaultValue: [32, undefined, undefined, "value"],
      range: [24],
      onRangeChange: [16],
      openEnded: [1, false],
      min: [32],
      max: [32],
      isDateDisabled: [16],
      disabled: [1, false],
      firstDayOfWeek: [4, 0],
      label: [2],
      yearRange: [24],
      monthChoice: [1, false],
      autoFocus: [1, false],
      locale: [2],
    },
    rf: [["element", 0]],
    b: [
      [focus, { ap: { w: (x: X) => x.c.getState?.().focusPending, c: "applyFocus" } }],
      [syncs, [["followValue", (x: X) => mv(x.s, "value")]]],
    ],
    sl: {
      day: [
        ["button", "day"],
        ["td", "cell"],
        ["table", "grid"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["div", "header"],
      ["button", "previousTrigger"],
      ["select", "monthSelect"],
      ["select", "yearSelect"],
      ["span", "title"],
      ["button", "nextTrigger"],
      ["table", "grid"],
      ["th", "weekday"],
      ["td", "cell"],
      ["button", "day"],
    ],
  },
  k: [
    "cell",
    "day",
    "grid",
    "header",
    "monthSelect",
    "nextTrigger",
    "previousTrigger",
    "root",
    "title",
    "weekday",
    "yearSelect",
  ],
  models: { value: [32, "value-change", (x: X) => x.c.getValue?.(), "defaultValue"] },
  ctl: (x: X) =>
    createCalendarController({
      id: x.s.id(),
      mode: () => x.p("mode"),
      granularity: () => x.p("granularity"),
      value: () => ov(x.s, "value"),
      defaultValue: x.p("defaultValue"),
      onValueChange: (v: unknown) => ch(x.s, undefined, "value", v),
      range: () => x.p("range"),
      get onRangeChange() {
        return x.p("onRangeChange");
      },
      openEnded: () => x.p("openEnded"),
      min: () => x.p("min"),
      max: () => x.p("max"),
      get isDateDisabled() {
        return x.p("isDateDisabled");
      },
      disabled: () => x.p("disabled"),
      firstDayOfWeek: () => x.p("firstDayOfWeek"),
      label: () => x.p("label"),
      yearRange: () => x.p("yearRange"),
      monthChoice: () => x.p("monthChoice"),
      autoFocus: x.p("autoFocus"),
      direction: readDirection,
      locale: () => x.p("locale") ?? locale(x.s.h),
      strings: () => calendarStrings,
    } as never),
  cb: binding,
  dy: days,
};

/**
 * `<wui-calendar>`: Calendar, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiCalendarElement extends WuiElement<WuiCalendarEventMap> {
  static override readonly family: Family = family;

  declare mode: CalendarMode;

  declare granularity: CalendarGranularity;

  /** The owner's span, in range mode, for an owner that holds it itself. */
  declare range: CalendarRange | undefined;

  /**
   * Called with a span once both of its ends are chosen, first to last: the consumer's to keep.
   * With `openEnded`, also with a span of one end, the other `null`.
   */
  declare onRangeChange: ((range: CalendarRange) => void) | undefined;

  /** A span may have one end only: the first choice is reported at once. */
  declare openEnded: boolean;

  /** The earliest day that can be chosen. Its time of day does not count. */
  declare min: Date | undefined;

  /** The latest day that can be chosen. Its time of day does not count. */
  declare max: Date | undefined;

  /** Rules out further days, one at a time. */
  declare isDateDisabled: ((date: Date) => boolean) | undefined;

  /** Rules out every day. */
  declare disabled: boolean;

  /** The weekday the grid's rows start on. */
  declare firstDayOfWeek: CalendarWeekday;

  /** Names the calendar. */
  declare label: string | undefined;

  /**
   * The first and the last year the year choice offers. Of a span of more than 150 years it lists
   * those within 50 of the year on show, then every tenth up to 200 away, then every hundredth:
   * choosing one brings the years around it.
   */
  declare yearRange: readonly [number, number] | undefined;

  /**
   * The header offers the month and the year as two choices (`getMonthSelectProps`,
   * `getYearSelectProps`) instead of a title. The grid, which a title would name, is named by the
   * month itself then.
   */
  declare monthChoice: boolean;

  /** Focus goes to the focused day as soon as the runtime has first rendered it. */
  declare autoFocus: boolean;

  /** The BCP 47 locale its month and weekday names follow. Default: the provider's. */
  declare locale: string | undefined;

  /**
   * The value now: setting it changes it without an event. Its attribute `value` is where it
   * starts (the chosen day at first, when the calendar holds it itself).
   */
  declare value: Date | null;
}

/** Registers `<wui-calendar>`; safe to call more than once. */
export function defineCalendar(): void {
  define("wui-calendar", WuiCalendarElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-calendar": WuiCalendarElement;
  }
}
