import type { Driver } from "../driver";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Date Picker Dialog (the month grid):
// https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/
// and Core's calendar controller tests (packages/core/src/__tests__/calendar.test.ts).

const day = (t: Driver, name: string) => t.getByRole("button", { name });
const cell = (t: Driver, name: string) => t.getByRole("gridcell", { name });

/** The month on show: the grid's name. */
const showing = (t: Driver, month: string) => {
  const grids = t.getAllByRole("grid");
  expect.names(grids, [month], "the month grid");
};

/** Tabs into the calendar fixture's grid: past "Previous month" and "Next month". */
async function enterGrid(t: Driver, fixture: "calendar" | "calendar-bounded" = "calendar") {
  await t.mount(fixture);
  await t.tab({ times: 3 });
}

export const calendarScenarios = defineScenarios("Calendar", [
  {
    id: "structure",
    title:
      "A named group with month buttons and a grid named by its month; each day a button named by its whole date in a gridcell, the chosen one selected",
    fixture: "calendar",
    async run(t) {
      await t.mount("calendar");
      const group = t.getByRole("group", { name: "Delivery date" });
      t.getByRole("button", { name: "Previous month", within: group });
      t.getByRole("button", { name: "Next month", within: group });
      showing(t, "March 2025");
      expect.equal(t.getAllByRole("gridcell").length, 42, "the gridcells (six weeks)");
      expect.selected(cell(t, "Friday, March 14, 2025"), true);
      expect.selected(cell(t, "Thursday, March 13, 2025"), false);
      day(t, "Saturday, March 1, 2025");
      day(t, "Saturday, April 5, 2025");
    },
  },
  {
    id: "one-tab-stop-on-chosen-day",
    title:
      "Tab reaches the grid once, on the chosen day, after the month buttons; the next Tab leaves the grid",
    fixture: "calendar",
    async run(t) {
      await t.mount("calendar");
      await t.tab();
      expect.focusedOn(t, "button", "Previous month", "first Tab");
      await t.tab();
      expect.focusedOn(t, "button", "Next month", "second Tab");
      await t.tab();
      expect.focused(t, day(t, "Friday, March 14, 2025"), "third Tab");
      await t.tab();
      expect.focusedOn(t, "button", "After", "Tab from the grid");
    },
  },
  {
    id: "arrows-move-by-day-and-week",
    title: "ArrowLeft and ArrowRight move a day, ArrowUp and ArrowDown a week",
    fixture: "calendar",
    async run(t) {
      await enterGrid(t);
      await t.press("ArrowLeft");
      expect.focused(t, day(t, "Thursday, March 13, 2025"), "ArrowLeft");
      await t.press("ArrowRight");
      expect.focused(t, day(t, "Friday, March 14, 2025"), "ArrowRight");
      await t.press("ArrowUp");
      expect.focused(t, day(t, "Friday, March 7, 2025"), "ArrowUp");
      await t.press("ArrowDown");
      expect.focused(t, day(t, "Friday, March 14, 2025"), "ArrowDown");
      expect.selected(cell(t, "Friday, March 14, 2025"), true);
    },
  },
  {
    id: "arrows-cross-into-another-month",
    title: "An arrow key past the month's edge shows the next or previous month, focus on the day",
    fixture: "calendar",
    async run(t) {
      await enterGrid(t);
      await t.press("ArrowUp");
      await t.press("ArrowUp");
      expect.focused(t, day(t, "Friday, February 28, 2025"), "ArrowUp twice");
      showing(t, "February 2025");
      await t.press("ArrowRight");
      expect.focused(t, day(t, "Saturday, March 1, 2025"), "ArrowRight from February 28");
      showing(t, "March 2025");
    },
  },
  {
    id: "home-end-move-to-week-start-and-end",
    title: "Home and End move to the first and the last day of the week",
    fixture: "calendar",
    async run(t) {
      await enterGrid(t);
      await t.press("Home");
      expect.focused(t, day(t, "Sunday, March 9, 2025"), "Home");
      await t.press("End");
      expect.focused(t, day(t, "Saturday, March 15, 2025"), "End");
    },
  },
  {
    id: "page-keys-move-by-month",
    title: "PageDown and PageUp move to the same day of the next and the previous month",
    fixture: "calendar",
    async run(t) {
      await enterGrid(t);
      await t.press("PageDown");
      expect.focused(t, day(t, "Monday, April 14, 2025"), "PageDown");
      showing(t, "April 2025");
      await t.press("PageUp");
      await t.press("PageUp");
      expect.focused(t, day(t, "Friday, February 14, 2025"), "PageUp twice");
      showing(t, "February 2025");
    },
  },
  {
    id: "shift-page-keys-move-by-year",
    title: "Shift+PageUp and Shift+PageDown move to the same day of the previous and the next year",
    fixture: "calendar",
    async run(t) {
      await enterGrid(t);
      await t.press("PageUp", { shift: true });
      expect.focused(t, day(t, "Thursday, March 14, 2024"), "Shift+PageUp");
      showing(t, "March 2024");
      await t.press("PageDown", { shift: true });
      await t.press("PageDown", { shift: true });
      expect.focused(t, day(t, "Saturday, March 14, 2026"), "Shift+PageDown twice");
      showing(t, "March 2026");
    },
  },
  {
    id: "enter-and-space-choose",
    title:
      "Enter or Space chooses the focused day: it reads selected, the one before does not, and focus stays",
    fixture: "calendar",
    async run(t) {
      await enterGrid(t);
      await t.press("ArrowRight");
      await t.press("Enter");
      expect.selected(cell(t, "Saturday, March 15, 2025"), true);
      expect.selected(cell(t, "Friday, March 14, 2025"), false);
      expect.focused(t, day(t, "Saturday, March 15, 2025"), "after Enter");
      await t.press("ArrowUp");
      await t.press(" ");
      expect.selected(cell(t, "Saturday, March 8, 2025"), true);
      expect.selected(cell(t, "Saturday, March 15, 2025"), false);
      expect.focused(t, day(t, "Saturday, March 8, 2025"), "after Space");
    },
  },
  {
    id: "click-chooses",
    title: "A click on a day chooses it",
    fixture: "calendar",
    async run(t) {
      await t.mount("calendar");
      await t.click(day(t, "Thursday, March 20, 2025"));
      expect.selected(cell(t, "Thursday, March 20, 2025"), true);
      expect.selected(cell(t, "Friday, March 14, 2025"), false);
    },
  },
  {
    id: "month-buttons-change-month",
    title: "The month buttons show the next and the previous month, and keep focus",
    fixture: "calendar",
    async run(t) {
      await t.mount("calendar");
      await t.click(t.getByRole("button", { name: "Next month" }));
      showing(t, "April 2025");
      expect.focusedByPress(t, t.getByRole("button", { name: "Next month" }), "after Next month");
      await t.click(t.getByRole("button", { name: "Previous month" }));
      await t.click(t.getByRole("button", { name: "Previous month" }));
      showing(t, "February 2025");
      expect.focusedByPress(
        t,
        t.getByRole("button", { name: "Previous month" }),
        "after Previous month",
      );
    },
  },
  {
    id: "month-and-year-choices-show-month",
    title:
      "Choosing a month and a year in the header's choices shows that month, the day kept; the month buttons move the choices along",
    fixture: "calendar-dropdowns",
    async run(t) {
      await t.mount("calendar-dropdowns");
      const month = () => t.getByRole("combobox", { name: "Select month" });
      const year = () => t.getByRole("combobox", { name: "Select year" });
      expect.value(month(), "March");
      expect.value(year(), "2025");
      showing(t, "March 2025");
      await t.selectOption(month(), "June");
      showing(t, "June 2025");
      await t.selectOption(year(), "2027");
      showing(t, "June 2027");
      expect.value(month(), "June");
      expect.value(year(), "2027");
      await t.tab({ times: 2 });
      expect.focused(t, day(t, "Monday, June 14, 2027"), "Tab from the year, past Next month");
      await t.click(t.getByRole("button", { name: "Next month" }));
      showing(t, "July 2027");
      expect.value(month(), "July");
    },
  },
  {
    id: "month-change-is-announced",
    title: "The month shown after a month button is pressed is said by a live region",
    fixture: "calendar",
    async run(t) {
      await t.mount("calendar");
      await t.click(t.getByRole("button", { name: "Next month" }));
      await t.frame();
      expect.that(
        t.spoken().some((text) => text.includes("April 2025")),
        `a live region says "April 2025"; heard: [${t.spoken().join(" | ")}]`,
      );
    },
  },
  {
    id: "disabled-day-is-inert",
    title:
      "A day that cannot be chosen says so, a click on it chooses nothing, and the arrow keys pass over it",
    fixture: "calendar",
    async run(t) {
      await t.mount("calendar");
      expect.disabled(day(t, "Wednesday, March 19, 2025"), true);
      expect.disabled(cell(t, "Wednesday, March 19, 2025"), true);
      // Tab first: a click sets where a browser's next Tab starts from, on the day clicked.
      await t.tab({ times: 3 });
      await t.press("ArrowDown");
      await t.press("ArrowLeft");
      expect.focused(t, day(t, "Thursday, March 20, 2025"), "ArrowDown, then ArrowLeft");
      await t.press("ArrowLeft");
      expect.focused(
        t,
        day(t, "Tuesday, March 18, 2025"),
        "ArrowLeft from March 20, over the disabled March 19",
      );
      await t.click(day(t, "Wednesday, March 19, 2025"));
      expect.selected(cell(t, "Wednesday, March 19, 2025"), false);
      expect.selected(cell(t, "Friday, March 14, 2025"), true);
    },
  },
  {
    id: "right-to-left-mirrors-arrows",
    title: "Laid out right to left, ArrowRight goes back a day and ArrowLeft on a day",
    fixture: "calendar",
    async run(t) {
      await t.mount("calendar", { direction: "rtl" });
      await t.tab({ times: 3 });
      await t.press("ArrowRight");
      expect.focused(t, day(t, "Thursday, March 13, 2025"), "ArrowRight, right to left");
      await t.press("ArrowLeft");
      await t.press("ArrowLeft");
      expect.focused(t, day(t, "Saturday, March 15, 2025"), "ArrowLeft twice, right to left");
    },
  },
  {
    id: "bounds-rule-out-days-and-hold-focus",
    title:
      "Days before the earliest and after the latest are disabled, and no key takes focus past them",
    fixture: "calendar-bounded",
    async run(t) {
      await enterGrid(t, "calendar-bounded");
      expect.disabled(day(t, "Sunday, March 9, 2025"), true);
      expect.disabled(day(t, "Friday, March 21, 2025"), true);
      expect.disabled(day(t, "Monday, March 10, 2025"), false);
      expect.focused(t, day(t, "Monday, March 10, 2025"), "on entering");
      for (const key of ["ArrowLeft", "ArrowUp", "Home", "PageUp"]) {
        await t.press(key);
        expect.focused(t, day(t, "Monday, March 10, 2025"), `${key} from the earliest day`);
      }
      await t.press("PageDown");
      expect.focused(t, day(t, "Monday, March 10, 2025"), "PageDown past the latest day");
      await t.press("ArrowDown");
      await t.press("ArrowDown");
      expect.focused(
        t,
        day(t, "Monday, March 17, 2025"),
        "ArrowDown twice: the second would pass the latest day",
      );
    },
  },
  {
    id: "disabled-calendar-is-inert",
    title:
      "A disabled calendar's days and month buttons are disabled, a click chooses nothing, and Tab passes it by",
    fixture: "calendar-disabled",
    async run(t) {
      await t.mount("calendar-disabled");
      expect.disabled(t.getByRole("button", { name: "Previous month" }), true);
      expect.disabled(t.getByRole("button", { name: "Next month" }), true);
      expect.disabled(day(t, "Thursday, March 20, 2025"), true);
      // Tab first: a click sets where a browser's next Tab starts from, on the day clicked.
      await t.tab();
      expect.focusedOn(t, "button", "Before", "first Tab");
      await t.tab();
      expect.focusedOn(t, "button", "After", "Tab past the disabled calendar");
      await t.click(day(t, "Thursday, March 20, 2025"));
      expect.selected(cell(t, "Thursday, March 20, 2025"), false);
    },
  },
  {
    id: "range-chooses-both-ends",
    title:
      "In range mode a first click marks one end and a second the other: both ends then read selected, the old span does not",
    fixture: "calendar-range",
    async run(t) {
      await t.mount("calendar-range");
      t.getByRole("group", { name: "Stay" });
      expect.selected(cell(t, "Monday, March 10, 2025"), true);
      expect.selected(cell(t, "Wednesday, March 12, 2025"), true);
      await t.click(day(t, "Monday, March 17, 2025"));
      await t.click(day(t, "Friday, March 14, 2025"));
      expect.selected(cell(t, "Friday, March 14, 2025"), true);
      expect.selected(cell(t, "Monday, March 17, 2025"), true);
      expect.selected(cell(t, "Monday, March 10, 2025"), false);
      expect.selected(cell(t, "Wednesday, March 12, 2025"), false);
    },
  },
  {
    id: "range-keyboard-chooses-both-ends",
    title: "In range mode Enter on one day and then on another chooses the span between them",
    fixture: "calendar-range",
    async run(t) {
      await t.mount("calendar-range");
      await t.tab({ times: 3 });
      expect.focused(t, day(t, "Monday, March 10, 2025"), "entering on the span's start");
      await t.press("ArrowDown");
      await t.press("Enter");
      await t.press("ArrowRight");
      await t.press("ArrowRight");
      await t.press("Enter");
      expect.selected(cell(t, "Monday, March 17, 2025"), true);
      expect.selected(cell(t, "Wednesday, March 19, 2025"), true);
      expect.selected(cell(t, "Monday, March 10, 2025"), false);
    },
  },
]);
