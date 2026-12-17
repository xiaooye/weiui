import { semanticPart, type WeiDOMProps } from "../dom";
import { createStore } from "../store";
import type { CalendarMode, CalendarRange } from "./calendar";
import {
  createDisclosureController,
  type DisclosureContentOptions,
  type DisclosureController,
  type DisclosureState,
} from "./disclosure";
import { baseController, type Controller, type Live, live, prevent } from "./shared";

/** Text typed into the field, and the value it was typed over. */
export interface DatePickerDraft {
  text: string;
  /**
   * The value when the text was typed. The field shows the text only while the value is still
   * this one: a value that changes another way — a day picked, a preset, the owner — replaces it.
   */
  base: Date | null;
}

export interface DatePickerState extends DisclosureState {
  /** The chosen date, while the picker holds it itself. */
  value: Date | null;
  /** The chosen span, while the picker holds it itself. */
  range: CalendarRange;
  /** The text being typed into the field; `null` shows the value, formatted. */
  draft: DatePickerDraft | null;
}

export interface DatePickerOptions {
  id: string;
  /** @default "single" */
  mode?: Live<CalendarMode>;
  /** The chosen date at first, when the picker holds it itself. */
  defaultValue?: Date | null;
  /**
   * The owner's date, for an owner that holds it itself (`null`: none). While this returns
   * anything but `undefined`, the picker shows exactly that and changes nothing on its own: a
   * choice only reports the date it asks for, through `onValueChange`.
   */
  value?: () => Date | null | undefined;
  /** Called with the date a choice asks for; `null` when it is cleared. */
  onValueChange?: (value: Date | null) => void;
  /** The owner's span, in range mode, for an owner that holds it itself. */
  range?: () => CalendarRange | undefined;
  /** Called with a span once both of its ends are chosen, first to last. */
  onRangeChange?: (range: readonly [Date, Date]) => void;
  disabled?: Live<boolean>;
  /** Names the trigger, or the field. */
  label?: Live<string | undefined>;
  /** The BCP 47 locale the date is shown in. @default "en-US" */
  locale?: Live<string | undefined>;
  /** Offers a button that clears the date. @default false */
  clearable?: Live<boolean>;
}

/** What a preset sets: a date, or a span by its first and last day. */
export type DatePickerPresetValue = Date | readonly [Date, Date];

export interface DatePickerController
  extends Controller<DatePickerState>,
    Omit<DisclosureController, keyof Controller<DisclosureState>> {
  /** The chosen date: the owner's while it holds it. */
  getValue(): Date | null;
  /** The chosen span: the owner's while it holds it. */
  getRange(): CalendarRange;
  /** What the field shows: the text being typed, or the date formatted; nothing for no date. */
  getText(): string;
  /** A date as the picker shows it, in its locale: "Jan 15, 2025". */
  format(date: Date): string;
  /** Whether the clear button is offered: it is wanted, and there is something to clear. */
  canClear(): boolean;
  /** A day is picked in the calendar: it becomes the date, shown, and the popup closes. */
  choose(date: Date): void;
  /** A span is picked in the calendar: it becomes the span, and the popup closes. */
  chooseRange(range: readonly [Date, Date]): void;
  /** A preset is picked: a date or a span, as it holds, and the popup closes. */
  choosePreset(value: DatePickerPresetValue): void;
  /** Clears the date and the text. */
  clear(): void;
  /** Text typed into the field. It stays on screen as typed, and is read as a date on `commitText`. */
  input(text: string): void;
  /**
   * Typing is over (the field is left, or Enter is pressed): text that reads as a date —
   * `MM/DD/YYYY` or `YYYY-MM-DD`, a day the month has — sets it. Other text is left as typed.
   */
  commitText(): void;
  getRootProps(): WeiDOMProps;
  /** The button that opens and closes the popup. */
  getTriggerProps(): WeiDOMProps;
  /** The field to type a date into; the popup opens when it takes focus. */
  getInputProps(): WeiDOMProps;
  getClearProps(): WeiDOMProps;
  /** The popup, a dialog that holds the calendar: rendered only while open. */
  getContentProps(options?: DisclosureContentOptions): WeiDOMProps;
  getPresetsProps(): WeiDOMProps;
  getPresetProps(value: DatePickerPresetValue): WeiDOMProps;
  /** A hidden input that carries the date to a form, as an ISO string; a span as two, comma-separated. */
  getHiddenInputProps(name?: string): WeiDOMProps;
}

function isSameDay(a: Date | null, b: Date | null): boolean {
  if (a === null || b === null) return a === b;
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** The start of a day, or nothing when the month has no such day (it would roll over). */
function existingDay(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month - 1, day);
  // `Date` reads a year below 100 as 19xx; the text means the year it says.
  date.setFullYear(year, month - 1, day);
  return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/** Typed text as a date: `MM/DD/YYYY` or `YYYY-MM-DD`. Anything else is no date. */
function parseDate(text: string): Date | null {
  const trimmed = text.trim();
  const us = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (us) return existingDay(Number(us[3]), Number(us[1]), Number(us[2]));
  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(trimmed);
  if (iso) return existingDay(Number(iso[1]), Number(iso[2]), Number(iso[3]));
  return null;
}

export function createDatePickerController(options: DatePickerOptions): DatePickerController {
  const store = createStore<DatePickerState>({
    open: false,
    value: options.defaultValue ?? null,
    range: [null, null],
    draft: null,
  });
  const disabled = () => live(options.disabled ?? false);
  const update = (patch: Partial<DatePickerState>) => {
    const state = store.getState();
    const changed = (Object.keys(patch) as (keyof DatePickerState)[]).some(
      (key) => patch[key] !== state[key],
    );
    if (changed) store.setState({ ...state, ...patch });
  };
  // Opening and closing, Escape, and a press outside are a disclosure's; its state is kept here.
  const disclosure = createDisclosureController({
    id: options.id,
    component: "date-picker",
    // The popup is rendered only while open.
    closedContent: "unmounted",
    // An Escape something in the popup has handled already is not the popup's to act on.
    ignoreHandledEscape: true,
    open: () => store.getState().open,
    onOpenChange: (open) => update({ open }),
  });

  const getValue = () => {
    const held = options.value?.();
    return held === undefined ? store.getState().value : held;
  };
  const getRange = () => options.range?.() ?? store.getState().range;

  const format = (date: Date) =>
    date.toLocaleDateString(live(options.locale) ?? "en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });

  const getText = () => {
    const value = getValue();
    const draft = store.getState().draft;
    if (draft !== null && isSameDay(draft.base, value)) return draft.text;
    return value === null ? "" : format(value);
  };

  /** Reports `value`; keeps it, unless the owner holds the date, with the text to show for it. */
  const commit = (value: Date | null, draft: DatePickerDraft | null) => {
    update(options.value?.() === undefined ? { value, draft } : { draft });
    options.onValueChange?.(value);
  };

  const choose = (date: Date) => {
    commit(date, null);
    disclosure.close();
  };

  const chooseRange = (range: readonly [Date, Date]) => {
    if (options.range?.() === undefined) update({ range });
    options.onRangeChange?.(range);
    disclosure.close();
  };

  const choosePreset = (value: DatePickerPresetValue) => {
    if (value instanceof Date) choose(value);
    else chooseRange(value);
  };

  const clear = () => commit(null, null);

  const commitText = () => {
    const draft = store.getState().draft;
    const date = draft === null ? null : parseDate(draft.text);
    // What was typed stays on screen as typed, now over the date it set.
    if (draft !== null && date !== null) commit(date, { text: draft.text, base: date });
  };

  const isoString = (date: Date | null) => (date === null ? "" : date.toISOString());

  return {
    ...disclosure,
    ...baseController(store),
    syncOpen: (open) => update({ open }),
    getValue,
    getRange,
    getText,
    format,
    canClear: () => live(options.clearable ?? false) && (getValue() !== null || getText() !== ""),
    choose,
    chooseRange,
    choosePreset,
    clear,
    input: (text) => {
      if (!disabled()) update({ draft: { text, base: getValue() } });
    },
    commitText,
    getRootProps: () => ({
      attributes: semanticPart("date-picker", "root", {
        state: disclosure.isOpen() ? "open" : "closed",
        disabled: disabled(),
      }),
    }),
    getTriggerProps: () => ({
      attributes: {
        ...disclosure.getTriggerProps().attributes,
        type: "button",
        disabled: disabled(),
        "aria-haspopup": "dialog",
        "aria-label": live(options.label),
      },
      listeners: {
        click: () => {
          if (!disabled()) disclosure.toggle();
        },
      },
    }),
    getInputProps: () => ({
      attributes: {
        ...semanticPart("date-picker", "input", { disabled: disabled() }),
        type: "text",
        value: getText(),
        disabled: disabled(),
        "aria-label": live(options.label),
      },
      listeners: {
        focus: () => {
          if (!disabled()) disclosure.open();
        },
        blur: commitText,
        keydown: (event) => {
          if (event.key === "Enter") commitText();
          // Focus stays in the field while the popup is open: Escape closes it from here.
          if (event.key === "Escape" && disclosure.isOpen()) {
            prevent(event);
            disclosure.close();
          }
        },
      },
    }),
    getClearProps: () => ({
      attributes: {
        ...semanticPart("date-picker", "clear"),
        type: "button",
        "aria-label": "Clear date",
        // Out of the tab order, where it has always been: Tab goes from the control on.
        tabindex: -1,
      },
      listeners: { click: clear },
    }),
    getContentProps: (content) => {
      const props = disclosure.getContentProps(content);
      return {
        ...props,
        attributes: { ...props.attributes, role: "dialog", "aria-label": "Choose date" },
      };
    },
    getPresetsProps: () => ({
      attributes: {
        ...semanticPart("date-picker", "presets"),
        role: "group",
        "aria-label": "Presets",
      },
    }),
    getPresetProps: (value) => ({
      attributes: { ...semanticPart("date-picker", "preset"), type: "button" },
      listeners: { click: () => choosePreset(value) },
    }),
    getHiddenInputProps: (name) => {
      const [start, end] = getRange();
      return {
        attributes: {
          ...semanticPart("date-picker", "hiddenInput"),
          type: "hidden",
          name,
          value:
            live(options.mode ?? "single") === "range"
              ? `${isoString(start)},${isoString(end)}`
              : isoString(getValue()),
          readonly: true,
        },
      };
    },
  };
}
