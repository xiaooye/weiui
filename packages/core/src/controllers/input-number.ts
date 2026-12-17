import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller, prevent } from "./shared";

export interface InputNumberState {
  /** The number, while the control holds it itself. */
  value: number;
  /**
   * The field's text while it is being typed in: kept as typed, so that a lone `-` or a trailing
   * `.` stays on screen. `null` shows the number, formatted.
   */
  draft: string | null;
}

/** A value, or a function that reads it afresh: for an option the owner can change. */
type Live<T> = T | (() => T);

export interface InputNumberOptions {
  id: string;
  /** @default -Infinity */
  min?: Live<number>;
  /** @default Infinity */
  max?: Live<number>;
  /** How far the arrow keys and the triggers move the number. @default 1 */
  step?: Live<number>;
  /** The number at first, when the control holds it itself. @default 0 */
  defaultValue?: number;
  /**
   * The owner's number, for an owner that holds it itself. While this returns a number, the
   * control shows exactly that and changes nothing on its own: a change only reports the number
   * it asks for, through `onValueChange`.
   */
  value?: () => number | undefined;
  /** Called with the number an interaction asks for, kept within bounds. */
  onValueChange?: (value: number) => void;
  disabled?: Live<boolean>;
  /** The BCP 47 locale the number is formatted for. @default "en-US" */
  locale?: Live<string | undefined>;
  /** How the number is formatted: `Intl.NumberFormat`'s options. None shows the plain number. */
  formatOptions?: Live<Intl.NumberFormatOptions | undefined>;
  /** The words for a number, for `aria-valuetext`; none uses the formatted number, if formatted. */
  formatValueText?: (value: number) => string | undefined;
}

export interface InputNumberController extends Controller<InputNumberState> {
  /** The number: the owner's while it holds it. */
  getValue(): number;
  /** What the field shows: the text being typed, or the number, formatted. */
  getText(): string;
  /** The number as the field shows it when it is not being typed in. */
  format(value: number): string;
  /** Sets the number, kept within bounds, and shows it. Always reports it. */
  setValue(value: number): void;
  /** Moves the number up by `steps` steps (down, for fewer than none). @default 1 */
  increment(steps?: number): void;
  decrement(steps?: number): void;
  /**
   * The field's text, as typed. It stays on screen as typed; once it reads as a whole number, that
   * number is set as well.
   */
  input(text: string): void;
  /** Typing is over: the field shows the number again, formatted. */
  endEditing(): void;
  getRootProps(): WeiDOMProps;
  getInputProps(): WeiDOMProps;
  getIncrementTriggerProps(): WeiDOMProps;
  getDecrementTriggerProps(): WeiDOMProps;
}

function live<T>(value: Live<T>): T {
  return typeof value === "function" ? (value as () => T)() : value;
}

/** Digits after the point, so that steps of 0.1 add up to 0.3 and not 0.30000000000000004. */
function decimals(value: number): number {
  const match = /(?:\.(\d+))?(?:e-(\d+))?$/i.exec(String(value));
  return (match?.[1]?.length ?? 0) + Number(match?.[2] ?? 0);
}

function roundTo(value: number, digits: number): number {
  return Number.isFinite(value) ? Number(value.toFixed(Math.min(digits, 100))) : value;
}

/**
 * Whether typed text reads as a whole number. Text on its way to one — `-`, `.`, `-.`, or `12.` —
 * does not: it is kept on screen, and not taken for a number yet.
 */
function isWholeNumber(text: string): boolean {
  if (text === "" || text === "-" || text === "." || text === "-.") return false;
  if (text.endsWith(".")) return false;
  return Number.isFinite(Number(text));
}

export function createInputNumberController(options: InputNumberOptions): InputNumberController {
  const ids = createIds("input-number", options.id);
  const min = () => live(options.min ?? -Infinity);
  const max = () => live(options.max ?? Infinity);
  const step = () => live(options.step ?? 1);
  const disabled = () => live(options.disabled ?? false);
  const store = createStore<InputNumberState>({ value: options.defaultValue ?? 0, draft: null });
  const getValue = () => options.value?.() ?? store.getState().value;
  const clamp = (value: number) => Math.max(min(), Math.min(max(), value));

  /** One formatter for as long as the locale and the options stay the same. */
  let formatter:
    | { locale: string; options: Intl.NumberFormatOptions; format: Intl.NumberFormat }
    | undefined;
  const format = (value: number) => {
    const formatOptions = live(options.formatOptions);
    if (formatOptions === undefined) return String(value);
    const locale = live(options.locale) ?? "en-US";
    if (formatter?.locale !== locale || formatter.options !== formatOptions)
      formatter = {
        locale,
        options: formatOptions,
        format: new Intl.NumberFormat(locale, formatOptions),
      };
    return formatter.format.format(value);
  };

  const update = (patch: Partial<InputNumberState>) => {
    const state = store.getState();
    const changed = (Object.keys(patch) as (keyof InputNumberState)[]).some(
      (key) => patch[key] !== state[key],
    );
    if (changed) store.setState({ ...state, ...patch });
  };

  /** Reports `value`, kept within bounds; keeps it unless the owner holds the number. */
  const commit = (value: number, draft: string | null) => {
    const clamped = clamp(value);
    update(options.value?.() === undefined ? { value: clamped, draft } : { draft });
    options.onValueChange?.(clamped);
  };

  const setValue = (value: number) => {
    if (!disabled()) commit(value, null);
  };

  const increment = (steps = 1) => {
    const value = getValue();
    const size = step();
    setValue(roundTo(value + steps * size, Math.max(decimals(value), decimals(size))));
  };

  const input = (text: string) => {
    if (disabled()) return;
    if (isWholeNumber(text)) commit(Number(text), text);
    else update({ draft: text });
  };

  /** What a key does to the number, or nothing for a key that is not ours. */
  const keyAction = (event: WeiUIEvent): (() => void) | undefined => {
    switch (event.key) {
      case "ArrowUp":
        return () => increment(1);
      case "ArrowDown":
        return () => increment(-1);
      case "PageUp":
        return () => increment(10);
      case "PageDown":
        return () => increment(-10);
      // Home and End go to a bound only where there is one.
      case "Home":
        return Number.isFinite(min()) ? () => setValue(min()) : undefined;
      case "End":
        return Number.isFinite(max()) ? () => setValue(max()) : undefined;
      default:
        return undefined;
    }
  };

  const trigger = (part: string, label: string, off: boolean, act: () => void): WeiDOMProps => ({
    attributes: {
      ...semanticPart("input-number", part, { disabled: off }),
      type: "button",
      "aria-label": label,
      // The field holds focus: the arrow keys do what these do.
      tabindex: -1,
      disabled: off,
    },
    listeners: { click: act },
  });

  return {
    ...baseController(store),
    getValue,
    getText: () => store.getState().draft ?? format(getValue()),
    format,
    setValue,
    increment,
    decrement: (steps = 1) => increment(-steps),
    input,
    endEditing: () => update({ draft: null }),
    getRootProps: () => ({
      attributes: {
        ...semanticPart("input-number", "root"),
        id: ids.root,
        // "true", not semanticPart's empty value: the attribute's value is part of the contract.
        "data-disabled": disabled() ? "true" : undefined,
      },
    }),
    getInputProps: () => {
      const value = getValue();
      const formatted = live(options.formatOptions) === undefined ? undefined : format(value);
      return {
        attributes: {
          ...semanticPart("input-number", "input", { disabled: disabled() }),
          type: "text",
          inputmode: "decimal",
          value: store.getState().draft ?? format(value),
          disabled: disabled(),
          role: "spinbutton",
          "aria-label": "Number input",
          "aria-valuenow": value,
          "aria-valuemin": Number.isFinite(min()) ? min() : undefined,
          "aria-valuemax": Number.isFinite(max()) ? max() : undefined,
          "aria-valuetext": options.formatValueText?.(value) ?? formatted,
        },
        listeners: {
          keydown: (event) => {
            const act = disabled() ? undefined : keyAction(event);
            if (act === undefined) return;
            prevent(event);
            act();
          },
          blur: () => update({ draft: null }),
        },
      };
    },
    getIncrementTriggerProps: () =>
      trigger("incrementTrigger", "Increment", disabled() || getValue() >= max(), () =>
        increment(1),
      ),
    getDecrementTriggerProps: () =>
      trigger("decrementTrigger", "Decrement", disabled() || getValue() <= min(), () =>
        increment(-1),
      ),
  };
}
