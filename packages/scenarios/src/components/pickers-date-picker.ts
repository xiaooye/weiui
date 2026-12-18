import { descriptionOf, isModal, nameOf, popupOf } from "../a11y";
import type { Driver } from "../driver";
import { resetForm, submitted } from "../harness";
import { defineScenarios, expect } from "../scenario";

// WAI-ARIA APG, Date Picker Dialog (a button opens a dialog holding the month grid) and Date Picker
// Combobox (a field whose popup is that dialog):
// https://www.w3.org/WAI/ARIA/apg/patterns/dialog-modal/examples/datepicker-dialog/
// https://www.w3.org/WAI/ARIA/apg/patterns/combobox/examples/combobox-datepicker/
// and Core's date picker controller tests (packages/core/src/__tests__/date-picker.test.ts).

/** The picker's button: its name starts with its label, and may go on to read the date. */
const trigger = (t: Driver, label = "Due date") =>
  t.getByRole("button", { name: new RegExp(`^${label}\\b`) });
const day = (t: Driver, name: string) => t.getByRole("button", { name });
const cell = (t: Driver, name: string) => t.getByRole("gridcell", { name });
const popup = (t: Driver) => t.getByRole("dialog", { name: "Choose date" });

/** The picker's field: a combobox, as the pattern has it, or a plain text field. */
const field = (t: Driver) =>
  t.queryByRole("combobox", { name: "Due date" }) ?? t.getByRole("textbox", { name: "Due date" });

async function openByClick(t: Driver) {
  await t.mount("date-picker");
  await t.click(trigger(t));
}

/** Empties the focused field with Backspace, one character at a time. */
async function emptyField(t: Driver) {
  const element = field(t) as HTMLInputElement;
  for (let left = element.value.length; left > 0; left -= 1) await t.press("Backspace");
}

export const datePickerScenarios = defineScenarios("DatePicker", [
  {
    id: "closed-initially",
    title:
      "A collapsed button that pops up a dialog and shows the picker's date; no dialog is in the accessibility tree",
    fixture: "date-picker",
    async run(t) {
      await t.mount("date-picker");
      const button = trigger(t);
      expect.expanded(button, false);
      expect.equal(popupOf(button), "dialog", "aria-haspopup of the button");
      expect.text("Mar 14, 2025", true);
      expect.absent(t, "dialog");
    },
  },
  {
    id: "button-reads-the-date",
    title: "The button's accessible name or description reads the date it shows",
    fixture: "date-picker",
    async run(t) {
      await t.mount("date-picker");
      const button = trigger(t);
      const read = `${nameOf(button)} ${descriptionOf(button)}`;
      expect.that(
        read.includes("Mar 14, 2025"),
        `the button reads "Mar 14, 2025"; it reads "${read.trim()}"`,
      );
    },
  },
  {
    id: "empty-button-name-holds-its-placeholder",
    title: "With no date, the button's accessible name holds the placeholder it shows",
    fixture: "date-picker",
    async run(t) {
      await t.mount("date-picker");
      const button = trigger(t, "Start date");
      const shown = (button.textContent ?? "").trim();
      expect.that(shown !== "", "the empty button shows a placeholder");
      expect.that(
        nameOf(button).includes(shown),
        `the button's name holds "${shown}"; it is "${nameOf(button)}"`,
      );
    },
  },
  {
    id: "click-opens-with-focus-on-date",
    title:
      "A click opens the dialog, the button reads expanded, and focus goes to the picker's date in the grid",
    fixture: "date-picker",
    async run(t) {
      await openByClick(t);
      popup(t);
      expect.expanded(trigger(t), true);
      t.getByRole("grid", { name: "March 2025" });
      expect.focused(t, day(t, "Friday, March 14, 2025"), "on opening");
      expect.selected(cell(t, "Friday, March 14, 2025"), true);
    },
  },
  {
    id: "enter-and-space-open",
    title: "Enter or Space on the focused button opens the dialog with focus on the date",
    fixture: "date-picker",
    async run(t) {
      await t.mount("date-picker");
      await t.tab();
      expect.focused(t, trigger(t), "after Tab");
      await t.press("Enter");
      expect.focused(t, day(t, "Friday, March 14, 2025"), "after Enter");
      await t.press("Escape");
      expect.absent(t, "dialog");
      await t.press(" ");
      expect.focused(t, day(t, "Friday, March 14, 2025"), "after Space");
    },
  },
  {
    id: "grid-keys-work-in-the-dialog",
    title: "The grid's keys move focus in the dialog: arrows by day and week, PageDown by month",
    fixture: "date-picker",
    async run(t) {
      await openByClick(t);
      await t.press("ArrowRight");
      expect.focused(t, day(t, "Saturday, March 15, 2025"), "ArrowRight");
      await t.press("ArrowDown");
      expect.focused(t, day(t, "Saturday, March 22, 2025"), "ArrowDown");
      await t.press("PageDown");
      expect.focused(t, day(t, "Tuesday, April 22, 2025"), "PageDown");
      popup(t);
    },
  },
  {
    id: "enter-chooses-and-returns-focus",
    title:
      "Enter on a day chooses it: the dialog closes, the button shows the date and has focus again",
    fixture: "date-picker",
    async run(t) {
      await openByClick(t);
      await t.press("ArrowRight");
      await t.press("Enter");
      expect.absent(t, "dialog");
      expect.text("Mar 15, 2025", true);
      expect.expanded(trigger(t), false);
      expect.focused(t, trigger(t), "after choosing");
    },
  },
  {
    id: "click-chooses-and-returns-focus",
    title: "A click on a day chooses it, closes the dialog and returns focus to the button",
    fixture: "date-picker",
    async run(t) {
      await openByClick(t);
      await t.click(day(t, "Thursday, March 20, 2025"));
      expect.absent(t, "dialog");
      expect.text("Mar 20, 2025", true);
      expect.focused(t, trigger(t), "after choosing");
    },
  },
  {
    id: "preset-chooses-and-returns-focus",
    title: "A preset sets its date, closes the dialog and returns focus to the button",
    fixture: "date-picker",
    async run(t) {
      await openByClick(t);
      const presets = t.getByRole("group", { name: "Presets" });
      await t.click(t.getByRole("button", { name: "End of March", within: presets }));
      expect.absent(t, "dialog");
      expect.text("Mar 31, 2025", true);
      expect.focused(t, trigger(t), "after the preset");
    },
  },
  {
    id: "escape-closes-without-choosing",
    title: "Escape closes the dialog, chooses nothing, and returns focus to the button",
    fixture: "date-picker",
    async run(t) {
      await openByClick(t);
      await t.press("ArrowRight");
      await t.press("Escape");
      expect.absent(t, "dialog");
      expect.text("Mar 14, 2025", true);
      expect.text("Mar 15, 2025", false);
      expect.focused(t, trigger(t), "after Escape");
    },
  },
  {
    id: "outside-press-closes",
    title: "A click outside closes the dialog and chooses nothing",
    fixture: "date-picker",
    async run(t) {
      await openByClick(t);
      await t.click(t.getByRole("button", { name: "Elsewhere" }));
      expect.absent(t, "dialog");
      expect.expanded(trigger(t), false);
      expect.text("Mar 14, 2025", true);
    },
  },
  {
    id: "escape-closes-only-the-picker-in-a-dialog",
    title:
      "In a modal dialog, Escape from the picker's popup closes only the popup, focus back on its button; a second Escape closes the dialog",
    fixture: "date-picker-in-dialog",
    async run(t) {
      await t.mount("date-picker-in-dialog");
      await t.click(t.getByRole("button", { name: "Plan trip" }));
      const dialog = t.getByRole("dialog", { name: "Plan trip" });
      expect.that(isModal(dialog), "the dialog is modal");
      await t.click(trigger(t, "Departure"));
      expect.focused(t, day(t, "Friday, March 14, 2025"), "on opening the picker");
      await t.press("Escape");
      expect.absent(t, "dialog", "Choose date");
      t.getByRole("dialog", { name: "Plan trip" });
      expect.focused(t, trigger(t, "Departure"), "after the first Escape");
      await t.press("Escape");
      expect.absent(t, "dialog");
      expect.focusedOn(t, "button", "Plan trip", "after the second Escape");
    },
  },
  {
    id: "form-value-is-the-date",
    title:
      "The form receives the date as an HTML date string (YYYY-MM-DD), and a newly chosen one in its place",
    fixture: "date-picker",
    async run(t) {
      await t.mount("date-picker");
      expect.equal(await submitted(t), "due=2025-03-14", "the form data");
      await t.click(trigger(t));
      await t.click(day(t, "Thursday, March 20, 2025"));
      expect.equal(await submitted(t), "due=2025-03-20", "the form data after choosing");
    },
  },
  {
    id: "form-reset-restores-first-date",
    title: "Resetting the form brings back the picker's first date",
    fixture: "date-picker",
    async run(t) {
      await t.mount("date-picker");
      await t.click(trigger(t));
      await t.click(day(t, "Thursday, March 20, 2025"));
      await resetForm(t);
      expect.text("Mar 14, 2025", true);
      expect.text("Mar 20, 2025", false);
    },
  },
  {
    id: "clear-empties-and-keeps-focus",
    title:
      "The clear button empties the picker — the button shows its placeholder, the form gets an empty value — and focus goes to the picker's button",
    fixture: "date-picker",
    async run(t) {
      await t.mount("date-picker");
      await t.click(t.getByRole("button", { name: "Clear date" }));
      expect.text("Mar 14, 2025", false);
      expect.text("Select date…", true);
      expect.focused(t, trigger(t), "after clearing");
      expect.equal(await submitted(t), "due=", "the form data after clearing");
    },
  },
  {
    id: "disabled-is-inert",
    title: "A disabled picker's button says so, ignores a click, and is left out of the tab order",
    fixture: "date-picker",
    async run(t) {
      await t.mount("date-picker");
      const start = trigger(t, "Start date");
      expect.disabled(start, true);
      await t.click(start);
      expect.absent(t, "dialog");
      // From the last control before it, Tab passes it by.
      await t.click(t.getByRole("button", { name: "Reset" }));
      await t.tab();
      expect.focusedOn(t, "button", "Elsewhere", "Tab from Reset, past the disabled picker");
    },
  },
  {
    id: "field-is-a-combobox-popping-up-a-dialog",
    title:
      "The typed field is a combobox that pops up a dialog and reads collapsed, then expanded once focus opens its popup",
    fixture: "date-picker-field",
    async run(t) {
      await t.mount("date-picker-field");
      const combobox = t.getByRole("combobox", { name: "Due date" });
      expect.equal(popupOf(combobox), "dialog", "aria-haspopup of the field");
      expect.expanded(combobox, false);
      await t.tab();
      expect.expanded(t.getByRole("combobox", { name: "Due date" }), true);
    },
  },
  {
    id: "field-focus-opens-and-keeps-focus",
    title: "The field reads the date; focusing it opens the dialog, focus staying in the field",
    fixture: "date-picker-field",
    async run(t) {
      await t.mount("date-picker-field");
      expect.value(field(t), "Mar 14, 2025");
      await t.tab();
      popup(t);
      expect.focused(t, field(t), "with the dialog open");
    },
  },
  {
    id: "field-arrow-down-enters-grid",
    title:
      "ArrowDown in the field moves focus to the date in the grid; choosing a day closes the dialog and returns focus to the field, which reads it",
    fixture: "date-picker-field",
    async run(t) {
      await t.mount("date-picker-field");
      await t.tab();
      await t.press("ArrowDown");
      expect.focused(t, day(t, "Friday, March 14, 2025"), "after ArrowDown");
      await t.press("ArrowRight");
      await t.press("Enter");
      expect.absent(t, "dialog");
      expect.focused(t, field(t), "after choosing");
      expect.value(field(t), "Mar 15, 2025");
    },
  },
  {
    id: "field-escape-closes-and-keeps-focus",
    title: "Escape in the field closes the dialog and keeps focus in the field",
    fixture: "date-picker-field",
    async run(t) {
      await t.mount("date-picker-field");
      await t.tab();
      popup(t);
      await t.press("Escape");
      expect.absent(t, "dialog");
      expect.focused(t, field(t), "after Escape");
      expect.value(field(t), "Mar 14, 2025");
    },
  },
  {
    id: "field-escape-from-grid-returns-to-field",
    title: "Escape in the grid closes the dialog and returns focus to the field, choosing nothing",
    fixture: "date-picker-field",
    async run(t) {
      await t.mount("date-picker-field");
      await t.tab();
      await t.press("ArrowDown");
      await t.press("ArrowRight");
      await t.press("Escape");
      expect.absent(t, "dialog");
      expect.focused(t, field(t), "after Escape");
      expect.value(field(t), "Mar 14, 2025");
    },
  },
  {
    id: "field-takes-typed-date",
    title: "A date typed as MM/DD/YYYY and committed with Enter becomes the picker's date",
    fixture: "date-picker-field",
    async run(t) {
      await t.mount("date-picker-field");
      await t.tab();
      await emptyField(t);
      await t.type("03/20/2025");
      await t.press("Enter");
      await t.press("ArrowDown");
      expect.focused(t, day(t, "Thursday, March 20, 2025"), "ArrowDown after the typed date");
      expect.selected(cell(t, "Thursday, March 20, 2025"), true);
    },
  },
  {
    id: "field-takes-typed-date-when-left",
    title: "A typed date is also taken when focus leaves the field",
    fixture: "date-picker-field",
    async run(t) {
      await t.mount("date-picker-field");
      await t.tab();
      await emptyField(t);
      await t.type("03/21/2025");
      await t.click(t.getByRole("button", { name: "Elsewhere" }));
      await t.click(field(t));
      await t.press("ArrowDown");
      expect.selected(cell(t, "Friday, March 21, 2025"), true);
      expect.selected(cell(t, "Friday, March 14, 2025"), false);
    },
  },
  {
    id: "field-refuses-text-that-is-no-date",
    title: "Text that is no date, or a date out of bounds, stays as typed and changes no date",
    fixture: "date-picker-field",
    async run(t) {
      await t.mount("date-picker-field");
      await t.tab();
      await emptyField(t);
      await t.type("soon");
      await t.press("Enter");
      expect.value(field(t), "soon");
      await emptyField(t);
      await t.type("04/02/2025");
      await t.press("Enter");
      expect.value(field(t), "04/02/2025");
      await t.press("ArrowDown");
      expect.selected(cell(t, "Friday, March 14, 2025"), true);
    },
  },
]);
