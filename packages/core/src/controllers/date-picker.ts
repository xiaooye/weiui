import { isPartElement, ownParts, partSelector, semanticPart, type WeiDOMProps } from "../dom";
import {
  type DatePickerStrings,
  datePickerStrings,
  type LocalizedOptions,
  localized,
} from "../i18n";
import { createIds } from "../ids";
import { createStore } from "../store";
import type { CalendarGranularity, CalendarMode, CalendarRange } from "./calendar";
import {
  createDisclosureController,
  type DisclosureContentOptions,
  type DisclosureController,
  type DisclosureState,
} from "./disclosure";
import {
  baseController,
  type Controller,
  compareDays as compareByDay,
  isSameDay,
  keyIs,
  type Live,
  live,
  prevent,
  updateStore,
} from "./shared";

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
  /** The text typed is no date that can be chosen: the field is marked invalid until it changes. */
  invalid: boolean;
  /**
   * How many times the keyboard has asked to go from the field into the calendar (ArrowDown): the
   * runtime moves focus there each time this changes.
   */
  calendarEntry: number;
  /**
   * Where focus is to go once the page has rendered what this change caused: into the calendar
   * (ArrowDown from the field), or back to the picker's own control (the popup closed). A runtime
   * that keeps no count of `calendarEntry` calls `applyFocus` while this is set.
   */
  focusPending: "calendar" | "control" | null;
}

export interface DatePickerOptions extends LocalizedOptions<DatePickerStrings> {
  id: string;
  /** @remarks Whether the picker selects one date or a date range.  @default "single" */
  mode?: Live<CalendarMode>;
  /**
   * @remarks `month`: a whole month is chosen, as its first day, and a form is given `YYYY-MM`.
   * @default "day"
   */
  granularity?: Live<CalendarGranularity>;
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
  /**
   * Called with a span once both of its ends are chosen, first to last: the consumer's to keep.
   * With `openEnded`, also with a span of one end, and cleared with none: the others are `null`.
   */
  onRangeChange?: (range: CalendarRange) => void;
  /**
   * A span may have one end only: after the first day the popup offers it as the start or as the
   * end of a span with no other. @default false
   */
  openEnded?: Live<boolean>;
  /** @remarks Prevents opening the picker or changing its date. */
  disabled?: Live<boolean>;
  /** The date can be read and submitted, not changed. */
  readOnly?: Live<boolean>;
  /** Names the trigger, or the field. */
  label?: Live<string | undefined>;
  /**
   * The IDs of the elements that name the trigger, or the field, over `label`; the trigger's name
   * goes on with what it shows.
   */
  labelledBy?: Live<string | undefined>;
  /** The IDs of the elements that describe the trigger, or the field. */
  describedBy?: Live<string | undefined>;
  /** What the trigger, or the field, reads with no date. @default the strings table's */
  placeholder?: Live<string | undefined>;
  /** Offers a button that clears the date. @default false */
  clearable?: Live<boolean>;
  /** The earliest date that can be chosen, by the day: typed text before it is not taken either. */
  min?: Live<Date | undefined>;
  /** The latest date that can be chosen, by the day. */
  max?: Live<Date | undefined>;
  /** A rule ruling out any other date: typed text for one is not taken either. */
  isDateDisabled?: (date: Date) => boolean;
}

/** What a preset sets: a date, or a span by its first and last day. */
export type DatePickerPresetValue = Date | readonly [Date, Date];

/** A preset the popup offers above the calendar: its button's text, and what it sets. */
export interface DatePickerPreset {
  label: string;
  value: DatePickerPresetValue;
}

export interface DatePickerController
  extends Controller<DatePickerState>,
    Omit<DisclosureController, keyof Controller<DisclosureState>> {
  /** The chosen date: the owner's while it holds it. */
  getValue(): Date | null;
  /** The chosen span: the owner's while it holds it. */
  getRange(): CalendarRange;
  /**
   * What the field shows: the text being typed, or the date formatted; in range mode the span, as
   * the locale writes one ("Jan 10 – 14, 2025"), or its start while it has no end. Nothing for no
   * date.
   */
  getText(): string;
  /** What the trigger, or the field, reads with no date: the option's, or the strings table's. */
  getPlaceholder(): string;
  /** A date as the picker shows it, in its locale: "Jan 15, 2025". */
  format(date: Date): string;
  /** Whether the clear button is offered: it is wanted, and there is something to clear. */
  canClear(): boolean;
  /**
   * A day is picked in the calendar: it becomes the date, shown, and the popup closes. `null`, a
   * calendar's model reporting no day, changes nothing.
   */
  choose(date: Date | null): void;
  /** A span is picked in the calendar: it becomes the span; with both of its ends, the popup closes. */
  chooseRange(range: CalendarRange): void;
  /** The day a span has as its one end, while the popup offers it as either (`openEnded`). */
  getOpenDay(): Date | null;
  /** What the popup offers it as: "From Jan 10, 2025", "Until Jan 10, 2025". */
  getOpenEndLabel(end: "start" | "end"): string;
  /** A preset is picked: a date or a span, as it holds, and the popup closes. */
  choosePreset(value: DatePickerPresetValue): void;
  /** Clears the date and the text. */
  clear(): void;
  /**
   * Its form was reset: the date and the span go back to where they started, the text with them,
   * and the popup closes. What the owner holds stays as the owner has it.
   */
  reset(): void;
  /** Text typed into the field. It stays on screen as typed, and is read as a date on `commitText`. */
  input(text: string): void;
  /**
   * Typing is over (the field is left, or Enter is pressed): text that reads as a date —
   * `YYYY-MM-DD`, numbers in the locale's order (`01/15/2025`, `15.1.2025`), or the date as the
   * picker shows it ("Jan 15, 2025"), a day the month has, one that is not ruled out — sets it; two
   * with a dash between them set a span. Nothing at all clears it. Other text is left as typed, and
   * marked invalid.
   */
  commitText(): void;
  /**
   * Moves focus where `focusPending` asks, once the page has rendered it; `element` is the
   * picker's root, or any element in it. Into the calendar: to its day with the tab stop. Back to
   * the control (the field, or the trigger): only when focus went with the popup — to the page
   * itself — and not when a press took it elsewhere; the field taking it back does not open the
   * popup again.
   */
  applyFocus(element: unknown): void;
  getRootProps(): WeiDOMProps;
  /** The button that opens and closes the popup. */
  getTriggerProps(): WeiDOMProps;
  /** The field to type a date into; the popup opens when it takes focus. */
  getInputProps(): WeiDOMProps;
  getClearProps(): WeiDOMProps;
  /** The popup, a dialog that holds the calendar: rendered only while open. */
  getContentProps(options?: DisclosureContentOptions): WeiDOMProps;
  /** The button that makes a span of one end (`getOpenDay`). */
  getOpenEndProps(end: "start" | "end"): WeiDOMProps;
  getPresetsProps(): WeiDOMProps;
  getPresetProps(value: DatePickerPresetValue): WeiDOMProps;
  /**
   * A hidden input that carries the date to a form as an HTML date string (`YYYY-MM-DD`, the day
   * as the picker shows it); a span as two, comma-separated.
   */
  getHiddenInputProps(name?: string): WeiDOMProps;
}

const monthNumber = (date: Date) => date.getFullYear() * 12 + date.getMonth();

/** The start of a day, or nothing when the month has no such day (it would roll over). */
function existingDay(year: number, month: number, day: number): Date | null {
  const date = new Date(year, month - 1, day);
  // `Date` reads a year below 100 as 19xx; the text means the year it says.
  date.setFullYear(year, month - 1, day);
  return date.getMonth() === month - 1 && date.getDate() === day ? date : null;
}

/** How the picker shows a date, and a month. */
const SHOWN_DAY = { month: "short", day: "numeric", year: "numeric" } as const;
const SHOWN_MONTH = { month: "short", year: "numeric" } as const;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/**
 * Text as the picker shows a date in `locale`, read back: the same parts in the same order, the
 * month by its name there. No date for text that does not match, or a locale that is not known.
 */
function parseShown(text: string, locale: string, shown: Intl.DateTimeFormatOptions): Date | null {
  try {
    const formatter = new Intl.DateTimeFormat(locale, shown);
    const partsOf = (date: Date) => formatter.formatToParts(date);
    // The month's name as it stands inside a whole date: some languages inflect it there.
    const names = Array.from({ length: 12 }, (_, month) =>
      (
        partsOf(new Date(2025, month, 15)).find((part) => part.type === "month")?.value ?? ""
      ).toLocaleLowerCase(locale),
    );
    const sample = partsOf(new Date(2025, 0, 15));
    const pattern = sample
      .map((part) => {
        if (part.type === "month") return `(${names.map(escapeRegExp).join("|")})`;
        if (part.type === "day") return "(\\d{1,2})";
        if (part.type === "year") return "(\\d{4})";
        return escapeRegExp(part.value).replace(/\s+/g, "\\s*");
      })
      .join("");
    const order = sample
      .map((part) => part.type)
      .filter((type) => type === "month" || type === "day" || type === "year");
    const found = new RegExp(`^${pattern}$`, "u").exec(
      text.trim().replace(/\s+/g, " ").toLocaleLowerCase(locale),
    );
    if (!found) return null;
    const read: Record<string, string> = {};
    order.forEach((type, index) => {
      read[type] = found[index + 1] ?? "";
    });
    const month = names.indexOf(read.month ?? "");
    if (month < 0) return null;
    return existingDay(Number(read.year), month + 1, Number(read.day ?? 1));
  } catch {
    return null;
  }
}

/** The digits of Arabic, Persian and Hindi as 0 to 9: a date is typed in either. */
const latinDigits = (text: string) =>
  text.replace(/[\u0660-\u0669\u06f0-\u06f9\u0966-\u096f]/g, (digit) =>
    String((digit.charCodeAt(0) - (digit < "\u0900" ? 0 : 6)) % 16),
  );

/** Whether `locale` writes the day of a date before its month. */
function isDayFirst(locale: string): boolean {
  try {
    const parts = new Intl.DateTimeFormat(locale).formatToParts(new Date(2025, 0, 15));
    const at = (type: string) => parts.findIndex((part) => part.type === type);
    return at("day") < at("month") && at("month") < at("year");
  } catch {
    return false;
  }
}

/**
 * Typed text as a date: `YYYY-MM-DD`, its numbers in the order of `locale`, or as shown there.
 * Anything else is no date.
 */
function parseDate(text: string, locale: string): Date | null {
  const trimmed = text.trim();
  const numbers = trimmed.split(/[\s./年月日-]+/u).filter((each) => each !== "");
  if (numbers.length === 3 && numbers.every((each) => /^\d+$/.test(each))) {
    const [a = "", b = "", c = ""] = numbers;
    if (a.length === 4) return existingDay(Number(a), Number(b), Number(c));
    if (c.length !== 4) return null;
    const [day, month] = isDayFirst(locale) ? [a, b] : [b, a];
    return existingDay(Number(c), Number(month), Number(day));
  }
  return parseShown(trimmed, locale, SHOWN_DAY);
}

/** Typed text as the first day of a month: `MM/YYYY`, `YYYY-MM`, or as shown in `locale`. */
function parseMonth(text: string, locale: string): Date | null {
  const trimmed = text.trim();
  const us = /^(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (us) return existingDay(Number(us[2]), Number(us[1]), 1);
  const iso = /^(\d{4})-(\d{1,2})$/.exec(trimmed);
  if (iso) return existingDay(Number(iso[1]), Number(iso[2]), 1);
  return parseShown(trimmed, locale, SHOWN_MONTH);
}

export function createDatePickerController(options: DatePickerOptions): DatePickerController {
  const text = localized(datePickerStrings, options);
  const store = createStore<DatePickerState>({
    open: false,
    value: options.defaultValue ?? null,
    range: [null, null],
    draft: null,
    invalid: false,
    calendarEntry: 0,
    focusPending: null,
  });
  // While Core gives focus back to the field, its taking focus is no ask to open the popup.
  let refocusing = false;
  const disabled = () => live(options.disabled ?? false);
  const readOnly = () => live(options.readOnly ?? false);
  const fixed = () => disabled() || readOnly();
  const isRange = () => live(options.mode ?? "single") === "range";
  const update = (patch: Partial<DatePickerState>) => updateStore(store, patch);
  // Opening and closing, Escape, and a press outside are a disclosure's; its state is kept here.
  const disclosure = createDisclosureController({
    id: options.id,
    component: "date-picker",
    // The popup is rendered only while open.
    closedContent: "unmounted",
    // An Escape something in the popup has handled already is not the popup's to act on.
    ignoreHandledEscape: true,
    open: () => store.getState().open,
    // Closed, focus goes back to the picker's control if it went with the popup.
    onOpenChange: (open) => update({ open, focusPending: open ? null : "control" }),
  });

  const getValue = () => {
    const held = options.value?.();
    return held === undefined ? store.getState().value : held;
  };
  const getRange = () => options.range?.() ?? store.getState().range;

  const byMonth = () => live(options.granularity ?? "day") === "month";
  const shown = () => (byMonth() ? SHOWN_MONTH : SHOWN_DAY);
  const format = (date: Date) => text.format().date(date, shown());

  /** The date a draft is typed over: in range mode the span's first. */
  const getBase = () => {
    const [start, end] = getRange();
    return isRange() ? (start ?? end) : getValue();
  };
  const getOpenEndLabel = (end: "start" | "end") => {
    const day = getBase();
    if (day === null) return "";
    return text.strings()[end === "start" ? "rangeFrom" : "rangeUntil"](format(day));
  };

  const getText = () => {
    const draft = store.getState().draft;
    if (draft !== null && isSameDay(draft.base, getBase())) return draft.text;
    if (isRange()) {
      const [start, end] = getRange();
      if (live(options.openEnded ?? false) && (start === null) !== (end === null))
        return getOpenEndLabel(end === null ? "start" : "end");
      if (start === null) return "";
      if (end === null || isSameDay(start, end)) return format(start);
      return text.format().dateRange(start, end, shown());
    }
    const value = getValue();
    return value === null ? "" : format(value);
  };

  /** Reports `value`; keeps it, unless the owner holds the date, with the text to show for it. */
  const commit = (value: Date | null, draft: DatePickerDraft | null) => {
    update({ draft, invalid: false, ...(options.value?.() === undefined ? { value } : {}) });
    options.onValueChange?.(value);
  };

  const choose = (date: Date | null) => {
    if (date === null) return;
    commit(date, null);
    disclosure.close();
  };

  const setRange = (range: CalendarRange) => {
    update({
      draft: null,
      invalid: false,
      ...(options.range?.() === undefined ? { range } : {}),
    });
    options.onRangeChange?.(range);
  };
  const chooseRange = (range: CalendarRange) => {
    setRange(range);
    if (range[0] !== null && range[1] !== null) disclosure.close();
  };

  const choosePreset = (value: DatePickerPresetValue) => {
    if (value instanceof Date) choose(value);
    else chooseRange(value);
  };

  const clear = () => {
    if (isRange()) setRange([null, null]);
    else commit(null, null);
  };

  const isRuledOut = (date: Date) => {
    // A month is held to its bounds by the month: its first day stands for all of it.
    const compareDays = (a: Date, b: Date) =>
      byMonth() ? monthNumber(a) - monthNumber(b) : compareByDay(a, b);
    const min = live(options.min);
    if (min !== undefined && compareDays(date, min) < 0) return true;
    const max = live(options.max);
    if (max !== undefined && compareDays(date, max) > 0) return true;
    return options.isDateDisabled?.(date) === true;
  };

  /** Typed text as a date that can be chosen: one ruled out is no more taken from the keyboard. */
  const readDate = (typed: string) => {
    const date = (byMonth() ? parseMonth : parseDate)(latinDigits(typed), text.locale());
    return date !== null && !isRuledOut(date) ? date : null;
  };
  /** Two dates with a dash between them; with `openEnded`, one before or after it. */
  const readRange = (typed: string): CalendarRange | null => {
    const [first = "", last = "", more] = ` ${typed} `
      .split(/\s*[–—~～至]\s*|\s+-\s+/u)
      .map((each) => each.trim());
    if (more !== undefined || (first === "" && last === "")) return null;
    const start = readDate(first);
    const end = readDate(last);
    if ((first !== "" && start === null) || (last !== "" && end === null)) return null;
    if (start === null || end === null)
      return live(options.openEnded ?? false) ? [start, end] : null;
    return compareByDay(start, end) <= 0 ? [start, end] : null;
  };

  const commitText = () => {
    const { draft, invalid } = store.getState();
    if (draft === null || fixed()) return;
    // What was typed over another date is no longer on screen; what it was read as is set already.
    if (!isSameDay(draft.base, getBase()) || invalid) return;
    if (draft.text.trim() === "") return getBase() === null ? update({ draft: null }) : clear();
    if (isRange()) {
      const range = readRange(draft.text);
      if (range !== null) return setRange(range);
    } else {
      const date = readDate(draft.text);
      if (date !== null) {
        // What was typed stays on screen as typed, now over the date it set.
        if (!isSameDay(date, getValue())) commit(date, { text: draft.text, base: date });
        return;
      }
    }
    update({ invalid: true });
  };

  const getPlaceholder = () =>
    live(options.placeholder) ?? text.strings()[byMonth() ? "monthPlaceholder" : "placeholder"];

  const triggerName = () => {
    const label = live(options.label);
    if (label === undefined) return undefined;
    // What it shows with no date is in its name too (WCAG 2.5.3).
    const shown = getText();
    return `${label}, ${shown === "" ? getPlaceholder() : shown}`;
  };

  /** The day as an HTML date string, in the calendar it is shown in: no time, no time zone. */
  const dateString = (date: Date | null) => {
    if (date === null) return "";
    const pad = (value: number, size: number) => String(value).padStart(size, "0");
    const month = `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1, 2)}`;
    return byMonth() ? month : `${month}-${pad(date.getDate(), 2)}`;
  };

  /** Focus to the picker's own control — its button, or its field — found from inside it. */
  const focusControl = (from: unknown) => {
    if (!isPartElement(from)) return;
    const root = from.closest(partSelector("date-picker", "root"));
    if (!isPartElement(root)) return;
    const [control] = [
      ...ownParts(root, "date-picker", "trigger"),
      ...ownParts(root, "date-picker", "input"),
    ];
    control?.focus();
  };

  const applyFocus = (element: unknown) => {
    const pending = store.getState().focusPending;
    if (pending === null) return;
    update({ focusPending: null });
    if (!isPartElement(element)) return;
    const root = element.closest(partSelector("date-picker", "root"));
    if (!isPartElement(root)) return;
    if (pending === "calendar") {
      const [content] = ownParts(root, "date-picker", "content");
      const day = content?.querySelectorAll(`${partSelector("calendar", "day")}[tabindex="0"]`)[0];
      if (isPartElement(day)) day.focus();
      return;
    }
    // Focus went with the popup when it is on the page itself now, or still in the popup.
    const page = (root as { ownerDocument?: { activeElement: unknown; body: unknown } })
      .ownerDocument;
    const [content] = ownParts(root, "date-picker", "content");
    const focused = page?.activeElement;
    const lost =
      focused === null ||
      focused === page?.body ||
      (content !== undefined &&
        (content as unknown as { contains(node: unknown): boolean }).contains(focused));
    if (!lost) return;
    refocusing = true;
    focusControl(root);
    refocusing = false;
  };

  return {
    ...disclosure,
    ...baseController(store),
    applyFocus,
    syncOpen: (open) => update({ open }),
    getValue,
    getRange,
    getText,
    format,
    canClear: () => live(options.clearable ?? false) && !readOnly() && getText() !== "",
    getOpenDay: () => {
      const [start, end] = getRange();
      const one = (start === null) !== (end === null);
      return isRange() && live(options.openEnded ?? false) && one ? (start ?? end) : null;
    },
    getOpenEndLabel,
    choose,
    chooseRange,
    choosePreset,
    clear,
    reset: () => {
      update({
        open: false,
        draft: null,
        invalid: false,
        ...(options.value?.() === undefined ? { value: options.defaultValue ?? null } : {}),
        ...(options.range?.() === undefined ? { range: [null, null] } : {}),
      });
    },
    input: (text) => {
      if (!fixed()) update({ draft: { text, base: getBase() }, invalid: false });
    },
    commitText,
    getPlaceholder,
    getRootProps: () => ({
      attributes: semanticPart("date-picker", "root", {
        state: disclosure.isOpen() ? "open" : "closed",
        disabled: disabled(),
      }),
    }),
    getTriggerProps: () => {
      const trigger = disclosure.getTriggerProps().attributes;
      const labelledBy = live(options.labelledBy);
      return {
        attributes: {
          ...trigger,
          type: "button",
          disabled: disabled(),
          "aria-haspopup": "dialog",
          "aria-disabled": readOnly() || undefined,
          // Its label, then what it shows (the date, or the placeholder): a name that replaced what
          // it shows would hide the date. Labelled by others, it goes on with its own content.
          "aria-label": labelledBy ? undefined : triggerName(),
          "aria-labelledby": labelledBy ? `${labelledBy} ${String(trigger?.id)}` : undefined,
          "aria-describedby": live(options.describedBy) || undefined,
        },
        listeners: {
          click: () => {
            if (!fixed()) disclosure.toggle();
          },
        },
      };
    },
    getInputProps: () => ({
      attributes: {
        ...semanticPart("date-picker", "input", { disabled: disabled() }),
        // Named, as the trigger is, for a label and for a form to send a person back to.
        id: createIds("date-picker", options.id).part("input"),
        type: "text",
        // A field that pops up the calendar's dialog: the APG's date picker combobox.
        role: "combobox",
        "aria-haspopup": "dialog",
        "aria-expanded": disclosure.isOpen(),
        "aria-controls": disclosure.getTriggerProps().attributes?.["aria-controls"],
        value: getText(),
        disabled: disabled(),
        readonly: readOnly() || undefined,
        "aria-invalid": store.getState().invalid || undefined,
        "aria-label": live(options.labelledBy) ? undefined : live(options.label),
        "aria-labelledby": live(options.labelledBy) || undefined,
        "aria-describedby": live(options.describedBy) || undefined,
      },
      listeners: {
        focus: () => {
          if (!fixed() && !refocusing) disclosure.open();
        },
        blur: commitText,
        keydown: (event) => {
          if (keyIs(event, "Enter")) commitText();
          // Down from the field goes into the calendar, opening the popup if it is not open.
          if (keyIs(event, "ArrowDown") && !fixed()) {
            prevent(event);
            disclosure.open();
            update({
              calendarEntry: store.getState().calendarEntry + 1,
              focusPending: "calendar",
            });
          }
          // Focus stays in the field while the popup is open: Escape closes it from here.
          if (keyIs(event, "Escape") && disclosure.isOpen()) {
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
        "aria-label": text.strings().clear,
      },
      listeners: {
        // The button goes as it clears: focus goes to the picker's own control, not the page.
        click: (event) => {
          clear();
          focusControl(event.currentTarget);
        },
      },
    }),
    getContentProps: (content) => {
      const props = disclosure.getContentProps(content);
      return {
        ...props,
        attributes: {
          ...props.attributes,
          role: "dialog",
          "aria-label": text.strings()[byMonth() ? "monthDialog" : "dialog"],
        },
      };
    },
    getOpenEndProps: (end) => ({
      attributes: { ...semanticPart("date-picker", "openEnd"), type: "button" },
      listeners: {
        click: () => {
          const day = getBase();
          if (day === null) return;
          setRange(end === "start" ? [day, null] : [null, day]);
          disclosure.close();
        },
      },
    }),
    getPresetsProps: () => ({
      attributes: {
        ...semanticPart("date-picker", "presets"),
        role: "group",
        "aria-label": text.strings().presets,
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
          value: isRange() ? `${dateString(start)},${dateString(end)}` : dateString(getValue()),
          readonly: true,
        },
      };
    },
  };
}
