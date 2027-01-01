import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import {
  type InputNumberStrings,
  inputNumberStrings,
  type LocalizedOptions,
  localizedStrings,
} from "../i18n";
import { createIds } from "../ids";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  clamp,
  decimals,
  isComposingKey,
  type Live,
  live,
  prevent,
  roundTo,
  updateStore,
} from "./shared";

export interface InputNumberState {
  /** The number, while the control holds it itself. */
  value: number;
  /**
   * The field's text while it is being typed in: kept as typed, so that a lone `-` or a trailing
   * `.` stays on screen. `null` shows the number, formatted.
   */
  draft: string | null;
}

export interface InputNumberOptions extends LocalizedOptions<InputNumberStrings> {
  id: string;
  /** No bound below while it gives none. @default -Infinity */
  min?: Live<number | undefined>;
  /** No bound above while it gives none. @default Infinity */
  max?: Live<number | undefined>;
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
  /** @remarks Prevents typing, stepping or otherwise changing the number. */
  disabled?: Live<boolean>;
  /** How the number is formatted: `Intl.NumberFormat`'s options. None shows the plain number. */
  formatOptions?: Live<Intl.NumberFormatOptions | undefined>;
  /** The words for a number, for `aria-valuetext`; none uses the formatted number, if formatted. */
  formatValueText?: (value: number) => string | undefined;
  /**
   * Names the spin button; `null` when a `<label>` for its input names it (a field's, through
   * `inputId`). @default the strings table's `inputNumber.label`
   */
  label?: Live<string | null | undefined>;
  /**
   * The IDs of the elements that name the spin button: given, it is named by them alone, and not
   * by `label`.
   */
  labelledBy?: Live<string | undefined>;
  /** The IDs of the elements that describe the input. */
  describedBy?: Live<string | undefined>;
  /** The input's ID, for a `<label>` to name it by (a field's). @default derived from `id` */
  inputId?: Live<string | undefined>;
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
  /**
   * Goes back to the first number (`defaultValue`), as its form's reset does, and drops what was
   * being typed. A number the owner holds stays the owner's: the first number is only asked for.
   */
  reset(): void;
  getRootProps(): WeiDOMProps;
  getInputProps(): WeiDOMProps;
  getIncrementTriggerProps(): WeiDOMProps;
  getDecrementTriggerProps(): WeiDOMProps;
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

/**
 * The keyboard a number field asks for: whole numbers get the digits alone (`numeric`); a step
 * with a fraction, or a format that writes one in `locale`, gets the locale's decimal separator
 * too (`decimal`). The field stays `type="text"`: a number input would reformat what is typed.
 */
export function numberInputMode(
  step: number,
  formatOptions: Intl.NumberFormatOptions | undefined,
  locale: string,
): "numeric" | "decimal" {
  if (!Number.isInteger(step)) return "decimal";
  if (formatOptions === undefined) return "numeric";
  const { maximumFractionDigits } = new Intl.NumberFormat(locale, formatOptions).resolvedOptions();
  return (maximumFractionDigits ?? 0) > 0 ? "decimal" : "numeric";
}

export function createInputNumberController(options: InputNumberOptions): InputNumberController {
  const ids = createIds("input-number", options.id);
  const text = localizedStrings(inputNumberStrings, options);
  const min = () => live(options.min) ?? -Infinity;
  const max = () => live(options.max) ?? Infinity;
  const step = () => live(options.step ?? 1);
  const disabled = () => live(options.disabled ?? false);
  /** The spin button's own name: none while it is named by reference or by its `<label>`. */
  const ownName = () => {
    if (live(options.labelledBy) !== undefined) return undefined;
    const label = live(options.label);
    return label === null ? undefined : (label ?? text.strings().label);
  };
  const store = createStore<InputNumberState>({ value: options.defaultValue ?? 0, draft: null });
  const getValue = () => options.value?.() ?? store.getState().value;
  const clampToRange = (value: number) => clamp(value, min(), max());

  /** One formatter for as long as the locale and the options stay the same. */
  let formatter:
    | { locale: string; options: Intl.NumberFormatOptions; format: Intl.NumberFormat }
    | undefined;
  const format = (value: number) => {
    const formatOptions = live(options.formatOptions);
    if (formatOptions === undefined) return String(value);
    const locale = text.locale();
    if (formatter?.locale !== locale || formatter.options !== formatOptions)
      formatter = {
        locale,
        options: formatOptions,
        format: new Intl.NumberFormat(locale, formatOptions),
      };
    return formatter.format.format(value);
  };

  const update = (patch: Partial<InputNumberState>) => updateStore(store, patch);

  /** Reports `value`, kept within bounds; keeps it unless the owner holds the number. */
  const commit = (value: number, draft: string | null) => {
    const clamped = clampToRange(value);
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
    reset: () => commit(options.defaultValue ?? 0, null),
    getRootProps: () => ({
      attributes: {
        ...semanticPart("input-number", "root"),
        id: ids.root,
        // "true", not semanticPart's empty value: the attribute's value is part of the contract.
        "data-disabled": disabled() ? "" : undefined,
      },
    }),
    getInputProps: () => {
      const value = getValue();
      const formatted = live(options.formatOptions) === undefined ? undefined : format(value);
      return {
        attributes: {
          ...semanticPart("input-number", "input", { disabled: disabled() }),
          type: "text",
          inputmode: numberInputMode(step(), live(options.formatOptions), text.locale()),
          value: store.getState().draft ?? format(value),
          disabled: disabled(),
          id: live(options.inputId) ?? ids.part("input"),
          role: "spinbutton",
          "aria-labelledby": live(options.labelledBy),
          "aria-describedby": live(options.describedBy) || undefined,
          "aria-label": ownName(),
          "aria-valuenow": value,
          "aria-valuemin": Number.isFinite(min()) ? min() : undefined,
          "aria-valuemax": Number.isFinite(max()) ? max() : undefined,
          "aria-valuetext": options.formatValueText?.(value) ?? formatted,
        },
        listeners: {
          keydown: (event) => {
            const act = disabled() || isComposingKey(event) ? undefined : keyAction(event);
            if (act === undefined) return;
            prevent(event);
            act();
          },
          blur: () => update({ draft: null }),
        },
      };
    },
    getIncrementTriggerProps: () =>
      trigger("incrementTrigger", text.strings().increment, disabled() || getValue() >= max(), () =>
        increment(1),
      ),
    getDecrementTriggerProps: () =>
      trigger("decrementTrigger", text.strings().decrement, disabled() || getValue() <= min(), () =>
        increment(-1),
      ),
  };
}
