import { FORM_HARNESS } from "../harness";

/*
 * Every picker's days are fixed: a fixture never depends on today. Day buttons are named by the
 * whole date in en-US, as `Intl.DateTimeFormat("en-US", { weekday: "long", month: "long",
 * day: "numeric", year: "numeric" })` writes it ("Friday, March 14, 2025"); the date picker shows
 * a date as `{ month: "short", day: "numeric", year: "numeric" }` writes it ("Mar 14, 2025").
 * Strings not given here are WeiUI's default English ones.
 */
const CALENDAR =
  'A calendar is a group (named as said) holding a button "Previous month", a button "Next month", and a grid named by the month on show ("March 2025") of six weeks, Sunday first, each day a gridcell holding one button named by its whole date; the gridcell of the chosen day reads selected (`aria-selected`), a day that cannot be chosen is a disabled button (and its gridcell reads disabled), and the grid has one tab stop: the chosen day';

/** The fixtures the pickers group's scenarios mount, by name, and exactly what each must render. */
export const pickersFixtureContracts = {
  calendar: `A single-date calendar named "Delivery date" in en-US, showing March 2025 with Friday, March 14, 2025 chosen; Wednesday, March 19, 2025 cannot be chosen; no earliest or latest day. ${CALENDAR}. After the calendar, a button "After".`,
  "calendar-dropdowns": `A single-date calendar named "Delivery date" in en-US with Friday, March 14, 2025 chosen, offering the month and the year as choices: in its header, between "Previous month" and "Next month", two native \`select\`s — "Select month" (options "January" … "December") and "Select year" (options "2020" … "2030") — in place of a title, reading "March" and "2025"; the grid is named by the month on show ("March 2025"). ${CALENDAR}.`,
  "calendar-bounded": `A single-date calendar named "Delivery date" in en-US with Monday, March 10, 2025 chosen, its earliest day March 10, 2025 and its latest March 20, 2025: every day before or after is disabled. ${CALENDAR}.`,
  "calendar-disabled": `A disabled single-date calendar named "Delivery date" in en-US showing March 2025 with Friday, March 14, 2025 chosen: every day button and both month buttons are disabled. ${CALENDAR}. Before the calendar, a button "Before"; after it, a button "After".`,
  "calendar-range": `A range calendar named "Stay" in en-US showing March 2025, its owner holding the span March 10 – March 12, 2025 (both ends read selected) and replacing it with each span the calendar reports once both ends are chosen. ${CALENDAR}.`,
  "date-picker": `A date picker in ${FORM_HARNESS}. The picker: a button named "Due date" (its name may go on to read the date) with \`aria-haspopup="dialog"\`, reading "Mar 14, 2025" — its first date, Friday, March 14, 2025 — or "Select date…" when it has none; form name "due"; a button "Clear date" beside it while it has a date; when opened, a dialog "Choose date" holding a group "Presets" with one button "End of March" (sets March 31, 2025), then a calendar (named "Calendar") showing the picker's date — ${CALENDAR}. Choosing a day or a preset closes the dialog. After the harness, a disabled date picker "Start date" with no date, then a button "Elsewhere".`,
  "date-picker-field": `A date picker with a typed field in ${FORM_HARNESS}. The picker: a text field named "Due date" (a combobox, \`aria-haspopup="dialog"\`, expanded while its popup is open) reading "Mar 14, 2025" — its first date, Friday, March 14, 2025; it takes a typed MM/DD/YYYY date on Enter or when left, between March 1, 2025 and March 31, 2025 only; form name "due"; the popup, opened when the field takes focus, is a dialog "Choose date" holding a calendar (named "Calendar") showing the picker's date — ${CALENDAR}. After the harness, a button "Elsewhere".`,
  "date-picker-in-dialog":
    'A button "Plan trip" that opens a modal dialog titled "Plan trip" holding a date picker whose button is named "Departure" (its name may go on to read the date), first date Friday, March 14, 2025 ("Mar 14, 2025"), opening a dialog "Choose date" with a calendar named "Calendar", and a button "Close" that closes the dialog.',
  "color-picker":
    'An inline color picker: a group named "Accent" whose color is first "#ff0000" (red), holding in order: a slider "Saturation and value" (one tab stop; its value is the saturation in percent, 0–100, its value text "saturation <s>%, value <v>%"; the arrow keys move saturation (left/right) and value (up/down) by 1%, with Shift by 10%), a slider "Hue" (0–360, step 1, first 0; a native range input, or one answering the same keys: arrows a step, Left and Right swapped right to left, Home and End to its ends), a slider "Alpha" (the opacity, 0–1, step 0.01, first 1; native range likewise), a radio group "Output format" of radios "HEX" (checked), "RGB", "HSL", "OKLCH" that write the color in that format, a text field "Color value (hex or oklch)" reading the color in the output format — hex as "#ff0000", the others with the opacity ("rgba(255, 0, 0, 1)", "hsla(0, 100%, 50%, 1)") — that sets a typed "#rrggbb" color when the edit is committed (Enter, or leaving the field) and sets nothing for text that is no color, a polite live region that says "Color changed to <hex>" on each change, and a listbox "Color swatches" of options named "#ff0000" (selected), "#00ff00", "#0000ff" that each set their color. After the picker, a button "After".',
  "color-picker-disabled":
    'As `color-picker`, but disabled: the group "Accent" with the slider "Saturation and value" disabled (`aria-disabled`, not focusable), the sliders "Hue" and "Alpha", every format radio, the text field and every swatch disabled. Before the picker, a button "Before"; after it, a button "After".',
} as const satisfies Record<string, string>;

export type PickersFixtureName = keyof typeof pickersFixtureContracts;
