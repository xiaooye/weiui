import { describe, expect, it, vi } from "vitest";
import {
  createDatePickerController,
  type DatePickerOptions,
  partSelector,
  type WeiUIEvent,
} from "../index";

function picker(options: Partial<DatePickerOptions> = {}) {
  return createDatePickerController({ id: "p", ...options });
}

const day = (year: number, month: number, date: number) => new Date(year, month, date);

/** A key event whose `preventDefault` really prevents. */
function key(name: string) {
  const event: WeiUIEvent & { defaultPrevented: boolean } = {
    key: name,
    defaultPrevented: false,
    preventDefault: vi.fn(() => {
      event.defaultPrevented = true;
    }),
  };
  return event;
}

/** Text typed into the field, then the field left. */
function type(controller: ReturnType<typeof picker>, text: string) {
  const listeners = controller.getInputProps().listeners;
  listeners?.focus?.({});
  controller.input(text);
  listeners?.blur?.({});
}

/**
 * A picker's page, as far as `applyFocus` reads it: its root, its control (a trigger or a field,
 * whose taking focus calls `onFocus`), and its popup holding the calendar's day with the tab stop.
 */
function fakePage(control: "trigger" | "input" = "input", onFocus: () => void = () => {}) {
  const page: { activeElement: unknown; body: unknown } = { activeElement: null, body: {} };
  const rootSelector = partSelector("date-picker", "root");
  const element = (selector: string, focused?: () => void) => {
    const made = {
      selector,
      closest: (wanted: string) => (wanted === rootSelector ? root : null),
      querySelectorAll: (): unknown[] => [],
      contains: (_node: unknown) => false,
      focus: () => {
        page.activeElement = made;
        focused?.();
      },
    };
    return made;
  };
  const day = element(`${partSelector("calendar", "day")}[tabindex="0"]`);
  const content = {
    ...element(partSelector("date-picker", "content")),
    contains: (node: unknown) => node === day,
    querySelectorAll: (wanted: string) => (wanted === day.selector ? [day] : []),
  };
  const field = element(partSelector("date-picker", control), onFocus);
  const root: {
    ownerDocument: typeof page;
    closest(wanted: string): unknown;
    querySelectorAll(wanted: string): unknown[];
    focus(): void;
  } = {
    ownerDocument: page,
    closest: (wanted: string) => (wanted === rootSelector ? root : null),
    querySelectorAll: (wanted: string) =>
      [field, content].filter((made) => made.selector === wanted),
    focus: () => {},
  };
  return { root, day, field, trigger: field, page };
}

describe("date picker: the popup", () => {
  it("opens and closes from the trigger, and not while disabled", () => {
    let off = false;
    const controller = picker({ disabled: () => off });
    const click = () => controller.getTriggerProps().listeners?.click?.({});
    click();
    expect(controller.isOpen()).toBe(true);
    expect(controller.getState().open).toBe(true);
    click();
    expect(controller.isOpen()).toBe(false);
    off = true;
    click();
    expect(controller.isOpen()).toBe(false);
    expect(controller.getTriggerProps().attributes).toMatchObject({ disabled: true });
  });

  it("opens when the field takes focus, and not while disabled", () => {
    const controller = picker();
    controller.getInputProps().listeners?.focus?.({});
    expect(controller.isOpen()).toBe(true);
    const off = picker({ disabled: true });
    off.getInputProps().listeners?.focus?.({});
    expect(off.isOpen()).toBe(false);
  });

  it("closes on Escape, in the popup or in the field", () => {
    const controller = picker();
    controller.open();
    const inPopup = key("Escape");
    controller.getContentProps().listeners?.keydown?.(inPopup);
    expect(inPopup.preventDefault).toHaveBeenCalled();
    expect(controller.isOpen()).toBe(false);

    controller.open();
    const inField = key("Escape");
    controller.getInputProps().listeners?.keydown?.(inField);
    expect(inField.preventDefault).toHaveBeenCalled();
    expect(controller.isOpen()).toBe(false);
    // Closed, the field leaves Escape alone.
    const again = key("Escape");
    controller.getInputProps().listeners?.keydown?.(again);
    expect(again.preventDefault).not.toHaveBeenCalled();
  });

  it("leaves an Escape the calendar has handled already alone", () => {
    const controller = picker();
    controller.open();
    const handled = key("Escape");
    handled.defaultPrevented = true;
    controller.getContentProps().listeners?.keydown?.(handled);
    expect(controller.isOpen()).toBe(true);
  });

  it("closes on a press outside, unless the one asked first keeps it open", () => {
    const controller = picker();
    controller.open();
    controller.interactOutside(key(""), (event) => event.preventDefault?.());
    expect(controller.isOpen()).toBe(true);
    controller.interactOutside();
    expect(controller.isOpen()).toBe(false);
  });

  it("is a dialog the trigger points at only while it is open", () => {
    const controller = picker({ label: "Due" });
    expect(controller.getTriggerProps().attributes).toMatchObject({
      type: "button",
      "aria-haspopup": "dialog",
      "aria-expanded": false,
      "aria-label": "Due, Select date…",
      "data-wui-component": "date-picker",
      "data-part": "trigger",
    });
    expect(controller.getTriggerProps().attributes?.["aria-controls"]).toBeUndefined();
    controller.open();
    const content = controller.getContentProps().attributes;
    expect(content).toMatchObject({ role: "dialog", "aria-label": "Choose date", id: "p-content" });
    expect(controller.getTriggerProps().attributes).toMatchObject({
      "aria-expanded": true,
      "aria-controls": "p-content",
    });
    expect(controller.getRootProps().attributes).toMatchObject({ "data-state": "open" });
  });
});

describe("date picker: the span shown, in range mode", () => {
  it("shows the start and the end in the locale, as Intl joins a span, and names the trigger by it", () => {
    let locale = "en-US";
    const controller = picker({ mode: "range", label: "Stay", locale: () => locale });
    expect(controller.getText()).toBe("");
    controller.chooseRange([day(2025, 0, 10), day(2025, 0, 14)]);
    const span = (start: Date, end: Date) =>
      new Intl.DateTimeFormat(locale, {
        month: "short",
        day: "numeric",
        year: "numeric",
      }).formatRange(start, end);
    expect(controller.getText()).toBe(span(day(2025, 0, 10), day(2025, 0, 14)));
    expect(controller.getText()).toMatch(/Jan 10\s*–\s*14, 2025/);
    expect(controller.getTriggerProps().attributes?.["aria-label"]).toBe(
      `Stay, ${controller.getText()}`,
    );
    // Across years, both dates in full.
    controller.chooseRange([day(2024, 11, 30), day(2025, 0, 2)]);
    expect(controller.getText()).toMatch(/Dec 30, 2024\s*–\s*Jan 2, 2025/);
    locale = "de-DE";
    expect(controller.getText()).toBe(span(day(2024, 11, 30), day(2025, 0, 2)));
  });

  it("shows a span begun but not ended as its start, and the owner's span while it holds one", () => {
    let held: [Date | null, Date | null] = [day(2025, 2, 3), null];
    const controller = picker({ mode: "range", range: () => held });
    expect(controller.getText()).toBe("Mar 3, 2025");
    held = [day(2025, 2, 3), day(2025, 2, 3)];
    expect(controller.getText()).toBe("Mar 3, 2025");
    held = [null, null];
    expect(controller.getText()).toBe("");
  });
});

describe("date picker: the date", () => {
  it("holds a day picked in the calendar, shows it in the locale, and closes", () => {
    const onValueChange = vi.fn();
    let locale = "en-US";
    const controller = picker({ onValueChange, locale: () => locale });
    expect(controller.getText()).toBe("");
    controller.open();
    controller.choose(day(2024, 0, 20));
    expect(onValueChange).toHaveBeenLastCalledWith(day(2024, 0, 20));
    expect(controller.getValue()).toEqual(day(2024, 0, 20));
    expect(controller.getText()).toBe("Jan 20, 2024");
    expect(controller.isOpen()).toBe(false);
    locale = "fr-FR";
    expect(controller.getText()).toMatch(/janv/);
  });

  it("changes nothing for a calendar reporting no day", () => {
    const onValueChange = vi.fn();
    const controller = picker({ onValueChange, defaultValue: day(2024, 0, 20) });
    controller.open();
    controller.choose(null);
    expect(onValueChange).not.toHaveBeenCalled();
    expect(controller.getValue()).toEqual(day(2024, 0, 20));
    expect(controller.isOpen()).toBe(true);
  });

  it("shows the owner's date and only asks, when the owner holds it", () => {
    let held: Date | null = day(2025, 5, 15);
    const onValueChange = vi.fn();
    const controller = picker({ value: () => held, onValueChange, clearable: true });
    expect(controller.getText()).toBe("Jun 15, 2025");
    controller.getClearProps().listeners?.click?.({});
    expect(onValueChange).toHaveBeenLastCalledWith(null);
    expect(controller.getText()).toBe("Jun 15, 2025");
    held = null;
    expect(controller.getText()).toBe("");
    expect(controller.canClear()).toBe(false);
  });

  it("offers to clear only what there is, where clearing is wanted", () => {
    expect(picker({ defaultValue: day(2025, 0, 1) }).canClear()).toBe(false);
    const controller = picker({ clearable: true, defaultValue: day(2025, 0, 1) });
    expect(controller.canClear()).toBe(true);
    expect(controller.getClearProps().attributes).toMatchObject({
      type: "button",
      "aria-label": "Clear date",
    });
    // Reachable by the keyboard: it is in the tab order.
    expect(controller.getClearProps().attributes).not.toHaveProperty("tabindex");
    controller.clear();
    expect(controller.getValue()).toBeNull();
    expect(controller.canClear()).toBe(false);
    controller.input("01/0");
    expect(controller.canClear()).toBe(true);
  });

  it("sets a preset's date or span, and closes", () => {
    const onValueChange = vi.fn();
    const onRangeChange = vi.fn();
    const controller = picker({ onValueChange, onRangeChange });
    controller.open();
    controller.getPresetProps(day(2024, 5, 1)).listeners?.click?.({});
    expect(onValueChange).toHaveBeenLastCalledWith(day(2024, 5, 1));
    expect(controller.isOpen()).toBe(false);
    controller.open();
    controller.choosePreset([day(2024, 5, 1), day(2024, 5, 7)]);
    expect(onRangeChange).toHaveBeenLastCalledWith([day(2024, 5, 1), day(2024, 5, 7)]);
    expect(controller.getRange()).toEqual([day(2024, 5, 1), day(2024, 5, 7)]);
    expect(controller.isOpen()).toBe(false);
    expect(controller.getPresetsProps().attributes).toMatchObject({
      role: "group",
      "aria-label": "Presets",
    });
  });

  it("holds a span picked in the calendar, unless the owner holds it, and closes", () => {
    const onRangeChange = vi.fn();
    const span = [day(2025, 0, 10), day(2025, 0, 20)] as const;
    const own = picker({ mode: "range", onRangeChange });
    own.open();
    own.chooseRange(span);
    expect(own.getRange()).toEqual(span);
    expect(own.isOpen()).toBe(false);
    const held = picker({ mode: "range", range: () => [null, null], onRangeChange });
    held.chooseRange(span);
    expect(onRangeChange).toHaveBeenCalledTimes(2);
    expect(held.getRange()).toEqual([null, null]);
  });
});

describe("date picker: typing a date", () => {
  it("reads MM/DD/YYYY and YYYY-MM-DD when the field is left, and keeps the text as typed", () => {
    const onValueChange = vi.fn();
    const controller = picker({ onValueChange });
    type(controller, " 01/20/2024 ");
    expect(onValueChange).toHaveBeenLastCalledWith(day(2024, 0, 20));
    expect(controller.getText()).toBe(" 01/20/2024 ");
    type(controller, "2024-2-3");
    expect(controller.getValue()).toEqual(day(2024, 1, 3));
  });

  it("reads the text on Enter as well, and leaves other keys alone", () => {
    const controller = picker();
    controller.input("2025-03-04");
    const tab = key("Tab");
    controller.getInputProps().listeners?.keydown?.(tab);
    expect(controller.getValue()).toBeNull();
    const enter = key("Enter");
    controller.getInputProps().listeners?.keydown?.(enter);
    expect(controller.getValue()).toEqual(day(2025, 2, 4));
    // Enter is still the form's: it is not prevented.
    expect(enter.preventDefault).not.toHaveBeenCalled();
  });

  it("leaves text that is no date as typed, and sets nothing", () => {
    const onValueChange = vi.fn();
    const controller = picker({ onValueChange, defaultValue: day(2025, 0, 1) });
    for (const text of ["02/31/2025", "2025-13-01", "tomorrow"]) {
      type(controller, text);
      expect(controller.getText()).toBe(text);
    }
    expect(onValueChange).not.toHaveBeenCalled();
    expect(controller.getValue()).toEqual(day(2025, 0, 1));
    // Nothing at all is no wrong date: it takes the date away.
    type(controller, "");
    expect(onValueChange).toHaveBeenCalledTimes(1);
    expect(controller.getValue()).toBeNull();
  });

  it("reads the date as the picker shows it, in the picker's locale", () => {
    const controller = picker({ defaultValue: day(2025, 0, 1) });
    type(controller, "Jan 15, 2025");
    expect(controller.getValue()).toEqual(day(2025, 0, 15));
    type(controller, "  dec 3,  2024 ");
    expect(controller.getValue()).toEqual(day(2024, 11, 3));
    type(controller, "Feb 30, 2025");
    expect(controller.getValue()).toEqual(day(2024, 11, 3));
    const german = picker({ locale: "de-DE" });
    const shown = german.format(day(2025, 2, 9));
    type(german, shown);
    expect(german.getValue()).toEqual(day(2025, 2, 9));
    // Not the English month in a German picker.
    type(german, "Mar 9, 2025");
    expect(german.getValue()).toEqual(day(2025, 2, 9));
    const roundTrip = picker({ locale: "en-GB" });
    type(roundTrip, roundTrip.format(day(2025, 8, 21)));
    expect(roundTrip.getValue()).toEqual(day(2025, 8, 21));
  });

  it("takes no typed date that is before min, after max, or ruled out", () => {
    const onValueChange = vi.fn();
    const controller = picker({
      onValueChange,
      min: day(2025, 0, 10),
      max: day(2025, 0, 20),
      isDateDisabled: (date) => date.getDay() === 0,
    });
    for (const text of ["01/09/2025", "01/21/2025", "01/12/2025"]) {
      type(controller, text);
      expect(controller.getText()).toBe(text);
    }
    expect(onValueChange).not.toHaveBeenCalled();
    expect(controller.getValue()).toBeNull();
    type(controller, "01/10/2025");
    expect(controller.getValue()).toEqual(day(2025, 0, 10));
    type(controller, "Jan 20, 2025");
    expect(controller.getValue()).toEqual(day(2025, 0, 20));
  });

  it("goes into the calendar on ArrowDown in the field, opening the popup first if need be", () => {
    const controller = picker();
    const down = key("ArrowDown");
    controller.getInputProps().listeners?.keydown?.(down);
    expect(down.preventDefault).toHaveBeenCalled();
    expect(controller.isOpen()).toBe(true);
    expect(controller.getState().calendarEntry).toBe(1);
    controller.getInputProps().listeners?.keydown?.(key("ArrowDown"));
    expect(controller.getState().calendarEntry).toBe(2);
    const off = picker({ disabled: true });
    off.getInputProps().listeners?.keydown?.(key("ArrowDown"));
    expect(off.getState().calendarEntry).toBe(0);
  });

  it("asks for focus in the calendar on ArrowDown, and moves it to the day with the tab stop", () => {
    const controller = picker();
    const { root, day, page } = fakePage();
    controller.getInputProps().listeners?.keydown?.(key("ArrowDown"));
    expect(controller.getState().focusPending).toBe("calendar");
    controller.applyFocus(root);
    expect(page.activeElement).toBe(day);
    expect(controller.getState().focusPending).toBe(null);
  });

  it("gives focus back to its control as it closes, only when focus went with the popup", () => {
    const controller = picker();
    const { root, trigger, page } = fakePage("trigger");
    controller.open();
    expect(controller.getState().focusPending).toBe(null);
    controller.close();
    expect(controller.getState().focusPending).toBe("control");
    // A press elsewhere took focus there: it stays.
    const elsewhere = {};
    page.activeElement = elsewhere;
    controller.applyFocus(root);
    expect(page.activeElement).toBe(elsewhere);
    // The popup went with focus in it: focus is on the page itself, and goes back.
    controller.open();
    controller.close();
    page.activeElement = page.body;
    controller.applyFocus(root);
    expect(page.activeElement).toBe(trigger);
  });

  it("does not open again as its field takes focus back", () => {
    const controller = picker();
    const { root, field, page } = fakePage("input", () =>
      controller.getInputProps().listeners?.focus?.({}),
    );
    controller.open();
    controller.close();
    page.activeElement = page.body;
    controller.applyFocus(root);
    expect(page.activeElement).toBe(field);
    expect(controller.isOpen()).toBe(false);
  });

  it("means the year it says, even below 100", () => {
    const controller = picker();
    type(controller, "0050-06-01");
    expect(controller.getValue()?.getFullYear()).toBe(50);
  });

  it("gives up the text when the date changes another way", () => {
    let held: Date | null = day(2025, 0, 1);
    const controller = picker({ value: () => held });
    controller.input("01/0");
    expect(controller.getText()).toBe("01/0");
    held = day(2025, 5, 1);
    expect(controller.getText()).toBe("Jun 1, 2025");

    const own = picker();
    own.input("2025-0");
    own.choose(day(2025, 0, 9));
    expect(own.getText()).toBe("Jan 9, 2025");
  });

  it("shows the owner's date, not the text, when the owner turns the typed date down", () => {
    const controller = picker({ value: () => day(2025, 0, 1) });
    type(controller, "02/02/2025");
    expect(controller.getText()).toBe("Jan 1, 2025");
  });

  it("is a text field named like the trigger", () => {
    const controller = picker({ label: "Due", defaultValue: day(2025, 0, 1) });
    expect(controller.getInputProps().attributes).toMatchObject({
      type: "text",
      value: "Jan 1, 2025",
      "aria-label": "Due",
      disabled: false,
    });
  });
});

describe("date picker: forms", () => {
  it("carries the date, or the span, as HTML date strings of the day it shows", () => {
    // Late in the day, local time: a UTC string would name the next day west of UTC.
    const date = new Date(2025, 0, 15, 23, 45);
    expect(picker({ defaultValue: date }).getHiddenInputProps("dob").attributes).toMatchObject({
      type: "hidden",
      name: "dob",
      value: "2025-01-15",
      readonly: true,
    });
    expect(picker().getHiddenInputProps("dob").attributes?.value).toBe("");
    const range = picker({ mode: "range", range: () => [day(2025, 0, 1), null] });
    expect(range.getHiddenInputProps("span").attributes?.value).toBe("2025-01-01,");
    expect(picker({ defaultValue: day(812, 11, 3) }).getHiddenInputProps().attributes?.value).toBe(
      "0812-12-03",
    );
  });

  it("names the button by its label and the date it shows", () => {
    // With no date it shows its placeholder, which its name holds too (WCAG 2.5.3).
    expect(picker({ label: "Due date" }).getTriggerProps().attributes?.["aria-label"]).toBe(
      "Due date, Select date…",
    );
    const asked = picker({ label: "Due date", placeholder: "Pick a day" });
    expect(asked.getPlaceholder()).toBe("Pick a day");
    expect(asked.getTriggerProps().attributes?.["aria-label"]).toBe("Due date, Pick a day");
    const dated = picker({ label: "Due date", defaultValue: day(2025, 2, 14) });
    expect(dated.getTriggerProps().attributes?.["aria-label"]).toBe("Due date, Mar 14, 2025");
    expect(picker().getTriggerProps().attributes?.["aria-label"]).toBeUndefined();
  });

  it("makes the field a combobox that pops up the dialog", () => {
    const controller = picker({ label: "Due date" });
    expect(controller.getInputProps().attributes).toMatchObject({
      role: "combobox",
      "aria-haspopup": "dialog",
      "aria-expanded": false,
      "aria-controls": undefined,
    });
    controller.open();
    expect(controller.getInputProps().attributes).toMatchObject({
      "aria-expanded": true,
      "aria-controls": controller.getContentProps().attributes?.id,
    });
  });

  it("puts its own date back on a form reset, and leaves the owner's", () => {
    const first = day(2025, 2, 14);
    const own = picker({ defaultValue: first });
    own.choose(day(2025, 2, 20));
    own.input("garbage");
    own.open();
    own.reset();
    expect(own.getValue()).toEqual(first);
    expect(own.getText()).toBe("Mar 14, 2025");
    expect(own.isOpen()).toBe(false);
    const held = day(2025, 5, 1);
    const owned = picker({ defaultValue: first, value: () => held });
    owned.reset();
    expect(owned.getValue()).toBe(held);
  });

  it("gives focus to its own button as the clear button clears", () => {
    const button = { focus: vi.fn() };
    const root = {
      closest: () => root,
      querySelectorAll: (selector: string) => (selector.includes('"trigger"') ? [button] : []),
      focus: vi.fn(),
    };
    Object.assign(button, { closest: () => root, querySelectorAll: () => [] });
    const clearButton = { closest: () => root, querySelectorAll: () => [], focus: vi.fn() };
    const onValueChange = vi.fn();
    const controller = picker({ defaultValue: day(2025, 2, 14), clearable: true, onValueChange });
    controller.getClearProps().listeners?.click?.({ currentTarget: clearButton });
    expect(onValueChange).toHaveBeenCalledWith(null);
    expect(button.focus).toHaveBeenCalledOnce();
  });

  it("marks the root disabled", () => {
    expect(picker({ disabled: true }).getRootProps().attributes).toMatchObject({
      "data-wui-component": "date-picker",
      "data-part": "root",
      "data-disabled": "",
      "data-state": "closed",
    });
  });
});
