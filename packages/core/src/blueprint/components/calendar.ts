/*
 * A calendar: a month's grid of days, a button for each, with the buttons that show the previous
 * and the next month, or a choice of month and year in their place. The grid has one tab stop,
 * which the arrow keys move from day to day; Core says where focus goes, and the page moves it
 * once that day is rendered.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  each,
  el,
  eq,
  fallback,
  from,
  get,
  invoke,
  item,
  model,
  not,
  omit,
  prop,
  provided,
  service,
  slot,
  state,
  text,
  when,
} from "../format";

export const calendar = blueprint({
  name: "Calendar",
  controller: "Calendar",
  options: {
    value: asModel({ current: call("getValue") }),
    mode: asProp({ default: "single" }),
    granularity: asProp(),
    range: asProp(),
    onRangeChange: asProp(),
    openEnded: asProp(),
    min: asProp(),
    max: asProp(),
    isDateDisabled: asProp(),
    disabled: asProp(),
    firstDayOfWeek: asProp({ default: 0 }),
    label: asProp(),
    yearRange: asProp(),
    monthChoice: asProp(),
    autoFocus: asProp(),
    today: omit("Today is the clock's: a test sets the clock, not the component."),
    // The provider's, unless the calendar is given its own (React's `locale`).
    locale: from(fallback(prop("locale"), provided("locale"))),
    // The arrow keys follow the reading direction the calendar is laid out in.
    direction: from(service("readDirection")),
  },
  parts: {
    Calendar: {
      tag: "div",
      part: "root",
      class: ["wui-calendar"],
      props: {
        locale: {
          type: "string",
          description:
            "The BCP 47 locale its month and weekday names follow. Default: the provider's.",
        },
      },
      // A key may move focus into a month not rendered yet: once it is, focus goes to its day.
      focus: { apply: { when: state("focusPending"), call: "applyFocus" } },
      // A date the owner changed — typed into a date picker's field — takes the tab stop with it.
      syncs: { followValue: model("value") },
      children: [
        el("div", {
          part: "header",
          class: ["wui-calendar__header"],
          children: [
            el("button", {
              part: "previousTrigger",
              class: ["wui-calendar__nav"],
              children: ["‹"],
            }),
            when(
              prop("monthChoice"),
              [
                el("div", {
                  class: ["wui-calendar__dropdowns"],
                  children: [
                    when(not(eq(prop("granularity"), "month")), [
                      el("select", {
                        part: "monthSelect",
                        class: ["wui-calendar__select"],
                        children: [
                          each(
                            call("getMonthOptions"),
                            "option",
                            [
                              el("option", {
                                attrs: { value: get(item("option"), "month") },
                                children: [text(get(item("option"), "label"))],
                              }),
                            ],
                            get(item("option"), "month"),
                          ),
                        ],
                      }),
                    ]),
                    el("select", {
                      part: "yearSelect",
                      class: ["wui-calendar__select"],
                      children: [
                        each(
                          call("getYearOptions"),
                          "year",
                          [
                            el("option", {
                              attrs: { value: item("year") },
                              children: [text(item("year"))],
                            }),
                          ],
                          item("year"),
                        ),
                      ],
                    }),
                  ],
                }),
              ],
              [
                el("span", {
                  part: "title",
                  class: ["wui-calendar__title"],
                  children: [text(call("getMonthLabel"))],
                }),
              ],
            ),
            el("button", { part: "nextTrigger", class: ["wui-calendar__nav"], children: ["›"] }),
          ],
        }),
        el("table", {
          part: "grid",
          class: ["wui-calendar__grid"],
          children: [
            when(not(eq(prop("granularity"), "month")), [
              el("thead", {
                children: [
                  el("tr", {
                    children: [
                      each(
                        call("getWeekdays"),
                        "weekday",
                        [
                          el("th", {
                            part: "weekday",
                            args: [item("weekday")],
                            class: ["wui-calendar__weekday"],
                            children: [text(get(item("weekday"), "label"))],
                          }),
                        ],
                        get(item("weekday"), "day"),
                      ),
                    ],
                  }),
                ],
              }),
            ]),
            el("tbody", {
              children: [
                each(
                  call("getWeeks"),
                  "week",
                  [
                    el("tr", {
                      children: [
                        each(
                          get(item("week"), "days"),
                          "date",
                          [
                            el("td", {
                              part: "cell",
                              args: [item("date")],
                              class: ["wui-calendar__day"],
                              children: [
                                el("button", {
                                  part: "day",
                                  args: [item("date")],
                                  class: ["wui-calendar__day-btn"],
                                  children: [
                                    // What a day shows: its number, unless the consumer says.
                                    slot({
                                      name: "day",
                                      scope: {
                                        date: item("date"),
                                        state: call("getDayState", item("date")),
                                      },
                                      fallback: [text(call("getDayLabel", item("date")))],
                                    }),
                                  ],
                                }),
                              ],
                            }),
                          ],
                          invoke(get(item("date"), "toISOString")),
                        ),
                      ],
                    }),
                  ],
                  get(item("week"), "key"),
                ),
              ],
            }),
          ],
        }),
      ],
    },
  },
});
