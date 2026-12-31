import { isPartElement, ownParts, partSelector, semanticPart, type WeiDOMProps } from "../dom";
import {
  type LocalizedOptions,
  localized,
  type TimePickerStrings,
  timePickerStrings,
} from "../i18n";
import { createIds } from "../ids";
import { createStore } from "../store";
import {
  createDisclosureController,
  type DisclosureContentOptions,
  type DisclosureController,
  type DisclosureState,
} from "./disclosure";
import {
  baseController,
  type Controller,
  keyIs,
  type Live,
  live,
  prevent,
  updateStore,
} from "./shared";

/** One of the two lists of the popup. */
export type TimePickerUnit = "hour" | "minute";

export interface TimePickerState extends DisclosureState {
  /** The chosen time (`HH:mm`), while the picker holds it itself. */
  value: string | null;
  /** The text being typed into the field; `null` shows the value, as the locale writes it. */
  draft: string | null;
  /**
   * Where focus is to go once the page has rendered what this change caused: to one of the lists,
   * or back to the picker's button (the popup closed). A runtime then calls `applyFocus`.
   */
  focusPending: TimePickerUnit | "control" | null;
}

export interface TimePickerOptions extends LocalizedOptions<TimePickerStrings> {
  id: string;
  /** The chosen time at first (`HH:mm`, 24 hours), when the picker holds it itself. */
  defaultValue?: string | null;
  /**
   * The owner's time (`HH:mm`, 24 hours), for an owner that holds it itself (`null`: none). While
   * this returns anything but `undefined`, a choice only reports the time it asks for.
   */
  value?: () => string | null | undefined;
  /** Called with the time a choice asks for, as `HH:mm`; `null` when it is cleared. */
  onValueChange?: (value: string | null) => void;
  /** The earliest time that can be chosen, `HH:mm`. Later than `max`, the span goes over midnight. */
  min?: Live<string | undefined>;
  /** The latest time that can be chosen, `HH:mm`. */
  max?: Live<string | undefined>;
  /**
   * @remarks Minutes from one time the lists offer to the next, counted from midnight; the arrow
   * keys go by it in the field. Any minute can be typed.  @default 5
   */
  step?: Live<number | undefined>;
  /** Offers a button that clears the time. @default false */
  clearable?: Live<boolean>;
  /** @remarks Prevents opening the picker or changing its time. */
  disabled?: Live<boolean>;
  /** The time can be read and submitted, not changed. */
  readOnly?: Live<boolean>;
  /** Names the field. */
  label?: Live<string | undefined>;
  /** The IDs of the elements that name the field, over `label`. */
  labelledBy?: Live<string | undefined>;
  /** The IDs of the elements that describe the field. */
  describedBy?: Live<string | undefined>;
  /** What the field reads with no time. @default the strings table's */
  placeholder?: Live<string | undefined>;
  /** Now, near which the lists open with no time chosen. @default the clock's */
  now?: () => Date;
}

/** One row of a list: an hour, or a minute. */
export interface TimePickerChoice {
  unit: TimePickerUnit;
  value: number;
  /** As the locale writes it: "2 PM", "05". */
  label: string;
  selected: boolean;
  /** It holds its list's one tab stop. */
  focused: boolean;
}

export interface TimePickerController
  extends Controller<TimePickerState>,
    Omit<DisclosureController, keyof Controller<DisclosureState>> {
  /** The chosen time as `HH:mm`: the owner's while it holds it. */
  getValue(): string | null;
  /** What the field shows: the text being typed, or the time as the locale writes it. */
  getText(): string;
  getPlaceholder(): string;
  /** Whether the clear button is offered. */
  canClear(): boolean;
  /** What a list offers: the hours, or the minutes of the hour chosen. */
  getChoices(unit: TimePickerUnit): readonly TimePickerChoice[];
  /** An hour or a minute is picked. The minute is the last of it: the popup closes. */
  choose(unit: TimePickerUnit, value: number): void;
  clear(): void;
  /** Its form was reset: the first time is back, unless the owner holds it, and the popup closes. */
  reset(): void;
  /** Text typed into the field: read as a time on `commitText`. */
  input(text: string): void;
  /**
   * Typing is over: "14:30", "1430", "2:30 pm" or a time as the locale writes it is taken, nothing
   * at all clears, and anything else, or a time out of bounds, gives way to the time there was.
   */
  commitText(): void;
  /** Moves focus where `focusPending` asks; `element` is the picker's root, or any element in it. */
  applyFocus(element: unknown): void;
  getRootProps(): WeiDOMProps;
  /** The field the time is typed into. */
  getInputProps(): WeiDOMProps;
  /** The button beside the field that opens and closes the lists. */
  getTriggerProps(): WeiDOMProps;
  getClearProps(): WeiDOMProps;
  /** The popup, a dialog that holds the two lists: rendered only while open. */
  getContentProps(options?: DisclosureContentOptions): WeiDOMProps;
  getListProps(unit: TimePickerUnit): WeiDOMProps;
  getOptionProps(choice: TimePickerChoice): WeiDOMProps;
  /** A hidden input that carries the time to a form, as `HH:mm`. */
  getHiddenInputProps(name?: string): WeiDOMProps;
}

const DAY = 24 * 60;

/** `HH:mm`, seconds let go, as minutes from midnight. */
function toMinutes(time: string | null | undefined): number | undefined {
  const [, hour, minute] = /^(\d{1,2}):(\d{2})(?::\d{2})?$/.exec(time?.trim() ?? "") ?? [];
  const minutes = Number(hour) * 60 + Number(minute);
  return Number(minute) < 60 && minutes < DAY ? minutes : undefined;
}

function toTime(minutes: number): string {
  const pad = (value: number) => String(value).padStart(2, "0");
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

/** A time of day as a date in UTC: formatted there, no time zone moves it. */
const dateAt = (minutes: number) => new Date(Date.UTC(2000, 0, 1, 0, minutes));

export function createTimePickerController(options: TimePickerOptions): TimePickerController {
  const text = localized(timePickerStrings, options);
  const ids = createIds("time-picker", options.id);
  const store = createStore<TimePickerState>({
    open: false,
    value: options.defaultValue || null,
    draft: null,
    focusPending: null,
  });
  const update = (patch: Partial<TimePickerState>) => updateStore(store, patch);
  const disabled = () => live(options.disabled ?? false);
  const readOnly = () => live(options.readOnly ?? false);
  const fixed = () => disabled() || readOnly();
  const disclosure = createDisclosureController({
    id: options.id,
    component: "time-picker",
    closedContent: "unmounted",
    ignoreHandledEscape: true,
    open: () => store.getState().open,
    onOpenChange: (open) => update({ open, focusPending: open ? "hour" : "control" }),
  });

  /** The time as minutes from midnight. */
  const getMinutes = () => {
    const held = options.value?.();
    return toMinutes(held === undefined ? store.getState().value : held);
  };
  const getValue = () => {
    const minutes = getMinutes();
    return minutes === undefined ? null : toTime(minutes);
  };

  const isAllowed = (minutes: number) => {
    const min = toMinutes(live(options.min)) ?? 0;
    const max = toMinutes(live(options.max)) ?? DAY - 1;
    return min <= max ? minutes >= min && minutes <= max : minutes >= min || minutes <= max;
  };
  const step = () => {
    const given = Math.floor(live(options.step) ?? 5);
    return given >= 1 ? given : 5;
  };
  /** Every time the lists offer, in order. */
  const offered = () =>
    Array.from({ length: Math.ceil(DAY / step()) }, (_, at) => at * step()).filter(isAllowed);
  /** The offered time nearest to `minutes`. */
  const nearest = (times: readonly number[], minutes: number) =>
    times.reduce<number | undefined>(
      (best, time) =>
        best === undefined || Math.abs(time - minutes) < Math.abs(best - minutes) ? time : best,
      undefined,
    );
  const nowNearest = (times: readonly number[]) => {
    const now = options.now?.() ?? new Date();
    return nearest(times, now.getHours() * 60 + now.getMinutes());
  };

  const write = (minutes: number, format: Intl.DateTimeFormatOptions) =>
    text
      .format()
      .date(dateAt(minutes), { ...format, timeZone: "UTC" })
      // Engines differ in the space before AM and PM: a server's markup is to be the page's.
      .replace(/[\u202f\u00a0]/g, " ");
  const show = (minutes: number) => write(minutes, { hour: "numeric", minute: "2-digit" });

  const getText = () => {
    const { draft } = store.getState();
    if (draft !== null) return draft;
    const minutes = getMinutes();
    return minutes === undefined ? "" : show(minutes);
  };

  /** What the locale writes for before noon and after it; the same where it counts 24 hours. */
  const halves = () =>
    [60, 13 * 60].map((minutes) =>
      show(minutes)
        .replace(/[\p{Nd}:.\s]/gu, "")
        .toLowerCase(),
    );
  const has12Hours = () => {
    const [before, after] = halves();
    return before !== after;
  };

  /** Typed text as minutes from midnight. */
  const parse = (typed: string): number | undefined => {
    const digits = text.format();
    let rest = typed.toLowerCase();
    // The locale's own digits, as it writes them.
    for (let digit = 0; digit < 10; digit += 1)
      rest = rest.split(digits.number(digit)).join(String(digit));
    const [before = "", after = ""] = has12Hours() ? halves() : [];
    const letters = rest.replace(/[\d:.\s]/g, "");
    const plain = letters.replace(/[^a-z]/g, "");
    const isBefore =
      (letters !== "" && [before, "上午"].includes(letters)) || ["am", "a"].includes(plain);
    const isAfter =
      (letters !== "" && [after, "下午"].includes(letters)) || ["pm", "p"].includes(plain);
    const numbers = isBefore || isAfter ? rest.replace(/[^\d:.]/g, "").replace(/\.+$/, "") : rest;
    const [, first, second = "0"] =
      /^(\d{1,2})(?:\s*[:.：時时点h]?\s*(\d{2})\s*分?)?$/.exec(numbers.trim()) ?? [];
    if (first === undefined) return undefined;
    let hour = Number(first);
    if (isBefore || isAfter) {
      if (hour > 12 || hour === 0) return undefined;
      hour = (hour % 12) + (isAfter ? 12 : 0);
    }
    return hour < 24 && Number(second) < 60 ? hour * 60 + Number(second) : undefined;
  };

  const commit = (minutes: number | null) => {
    const value = minutes === null ? null : toTime(minutes);
    const changed = value !== getValue();
    update(options.value?.() === undefined ? { value, draft: null } : { draft: null });
    if (changed) options.onValueChange?.(value);
  };

  const commitText = () => {
    const { draft } = store.getState();
    if (draft === null || fixed()) return;
    if (draft.trim() === "") return commit(null);
    const minutes = parse(draft);
    if (minutes !== undefined && isAllowed(minutes)) commit(minutes);
    else update({ draft: null });
  };

  /** The minutes offered in an hour, with the chosen one, which may lie between two steps. */
  const minutesIn = (hour: number) => {
    const chosen = getMinutes();
    const times = offered().filter((time) => Math.floor(time / 60) === hour);
    if (chosen !== undefined && Math.floor(chosen / 60) === hour && !times.includes(chosen))
      times.push(chosen);
    return times.sort((a, b) => a - b);
  };

  const getChoices = (unit: TimePickerUnit): readonly TimePickerChoice[] => {
    const chosen = getMinutes();
    const times = offered();
    const stop = chosen ?? nowNearest(times);
    if (stop === undefined) return [];
    const part = (time: number) => (unit === "hour" ? Math.floor(time / 60) : time % 60);
    const rows = unit === "minute" ? minutesIn(Math.floor(stop / 60)) : [...times, stop];
    return [...new Set(rows.map(part))]
      .sort((a, b) => a - b)
      .map((value) => ({
        unit,
        value,
        label:
          unit === "hour"
            ? write(value * 60, { hour: "numeric" })
            : text.format().number(value, { minimumIntegerDigits: 2 }),
        selected: chosen !== undefined && part(chosen) === value,
        focused: part(stop) === value,
      }));
  };

  /** Takes an hour, with the minute there was or the nearest to it, or a minute of the hour. */
  const take = (unit: TimePickerUnit, value: number) => {
    if (fixed()) return;
    const chosen = getMinutes();
    const from = chosen ?? nowNearest(offered()) ?? 0;
    if (unit === "minute") return commit(from - (from % 60) + value);
    const wanted = value * 60 + (chosen === undefined ? 0 : from % 60);
    const minutes = isAllowed(wanted) ? wanted : nearest(minutesIn(value), wanted);
    if (minutes !== undefined) commit(minutes);
  };

  const choose = (unit: TimePickerUnit, value: number) => {
    if (fixed()) return;
    take(unit, value);
    if (unit === "minute" || minutesIn(value).length < 2) disclosure.close();
    else update({ focusPending: "minute" });
  };

  /** One step on or back in the field, to the next time offered. */
  const stepBy = (way: 1 | -1) => {
    commitText();
    const times = way > 0 ? offered() : offered().reverse();
    const from = getMinutes();
    const next =
      from === undefined ? nowNearest(times) : times.find((time) => (time - from) * way > 0);
    if (next !== undefined) commit(next);
  };

  const rootOf = (element: unknown): HTMLElement | undefined => {
    const root = isPartElement(element)
      ? element.closest(partSelector("time-picker", "root"))
      : undefined;
    return isPartElement(root) ? (root as unknown as HTMLElement) : undefined;
  };
  const partsOf = (element: unknown, part: string, filter?: string): HTMLElement[] => {
    const root = rootOf(element);
    return root ? (ownParts(root, "time-picker", part, filter) as unknown as HTMLElement[]) : [];
  };
  const optionsOf = (element: unknown, unit: TimePickerUnit) =>
    partsOf(element, "option", `[data-unit="${unit}"]`);
  const stopOf = (element: unknown, unit: TimePickerUnit) =>
    optionsOf(element, unit).find((option) => option.tabIndex === 0);

  const applyFocus = (element: unknown) => {
    const pending = store.getState().focusPending;
    if (pending === null) return;
    update({ focusPending: null });
    const root = rootOf(element);
    if (!root) return;
    if (pending !== "control") {
      // Each list opens with its own in the middle, and the page stays where it is.
      const units: readonly TimePickerUnit[] = pending === "hour" ? ["hour", "minute"] : [pending];
      for (const unit of units) {
        const option = stopOf(root, unit);
        const list = option?.parentElement;
        if (option && list)
          list.scrollTop = option.offsetTop - (list.clientHeight - option.offsetHeight) / 2;
      }
      stopOf(root, pending)?.focus({ preventScroll: true });
      return;
    }
    // Only when focus went with the popup: to the page itself, or still in it.
    const { activeElement, body } = root.ownerDocument;
    const [content] = partsOf(root, "content");
    if (activeElement && activeElement !== body && !content?.contains(activeElement)) return;
    partsOf(root, "trigger")[0]?.focus();
  };

  return {
    ...disclosure,
    ...baseController(store),
    applyFocus,
    syncOpen: (open) => update({ open }),
    getValue,
    getText,
    getPlaceholder: () => live(options.placeholder) ?? text.strings().placeholder,
    canClear: () => live(options.clearable ?? false) && !fixed() && getText() !== "",
    getChoices,
    choose,
    clear: () => {
      if (!fixed()) commit(null);
    },
    reset: () =>
      update({
        open: false,
        draft: null,
        ...(options.value?.() === undefined ? { value: options.defaultValue || null } : {}),
      }),
    input: (typed) => {
      if (!fixed()) update({ draft: typed });
    },
    commitText,
    getRootProps: () => ({
      attributes: semanticPart("time-picker", "root", {
        state: disclosure.isOpen() ? "open" : "closed",
        disabled: disabled(),
      }),
    }),
    getInputProps: () => ({
      attributes: {
        ...semanticPart("time-picker", "input", { disabled: disabled() }),
        id: ids.part("input"),
        type: "text",
        inputmode: has12Hours() ? undefined : "numeric",
        autocomplete: "off",
        value: getText(),
        disabled: disabled(),
        readonly: readOnly() || undefined,
        "aria-label": live(options.labelledBy) ? undefined : live(options.label),
        "aria-labelledby": live(options.labelledBy) || undefined,
        "aria-describedby": live(options.describedBy) || undefined,
      },
      listeners: {
        blur: commitText,
        keydown: (event) => {
          if (keyIs(event, "Enter")) commitText();
          if (!keyIs(event, "ArrowUp", "ArrowDown") || fixed()) return;
          prevent(event);
          stepBy(keyIs(event, "ArrowUp") ? 1 : -1);
        },
      },
    }),
    getTriggerProps: () => ({
      attributes: {
        ...disclosure.getTriggerProps().attributes,
        type: "button",
        disabled: fixed(),
        "aria-haspopup": "dialog",
        "aria-label": text.strings().dialog,
      },
      listeners: {
        click: () => {
          if (!fixed()) disclosure.toggle();
        },
      },
    }),
    getClearProps: () => ({
      attributes: {
        ...semanticPart("time-picker", "clear"),
        type: "button",
        "aria-label": text.strings().clear,
      },
      listeners: {
        // The button goes as it clears: focus goes to the field, not the page.
        click: (event) => {
          const [input] = partsOf(event.currentTarget, "input");
          if (!fixed()) commit(null);
          input?.focus();
        },
      },
    }),
    getContentProps: (content) => {
      const props = disclosure.getContentProps(content);
      return {
        ...props,
        attributes: { ...props.attributes, role: "dialog", "aria-label": text.strings().dialog },
      };
    },
    getListProps: (unit) => ({
      attributes: {
        ...semanticPart("time-picker", "list"),
        role: "listbox",
        "aria-label": text.strings()[unit === "hour" ? "hours" : "minutes"],
      },
    }),
    getOptionProps: ({ unit, value, selected, focused }) => ({
      attributes: {
        ...semanticPart("time-picker", "option", { selected }),
        type: "button",
        role: "option",
        tabindex: focused ? 0 : -1,
        "aria-selected": selected,
        "data-unit": unit,
        "data-value": value,
      },
      listeners: {
        click: () => choose(unit, value),
        // The arrows choose as they go, as a list of one choice does; across, to the other list.
        keydown: (event) => {
          if (keyIs(event, "ArrowLeft", "ArrowRight")) {
            prevent(event);
            stopOf(event.currentTarget, unit === "hour" ? "minute" : "hour")?.focus();
            return;
          }
          if (!keyIs(event, "ArrowUp", "ArrowDown", "Home", "End")) return;
          prevent(event);
          const rows = optionsOf(event.currentTarget, unit);
          const at = rows.indexOf(event.currentTarget as HTMLElement);
          const to = keyIs(event, "Home")
            ? 0
            : keyIs(event, "End")
              ? rows.length - 1
              : at + (keyIs(event, "ArrowUp") ? -1 : 1);
          const row = rows[to];
          if (!row) return;
          row.focus();
          take(unit, Number(row.dataset.value));
        },
      },
    }),
    getHiddenInputProps: (name) => ({
      attributes: {
        ...semanticPart("time-picker", "hiddenInput"),
        type: "hidden",
        name,
        value: getValue() ?? "",
        disabled: disabled() || undefined,
        readonly: true,
      },
    }),
  };
}
