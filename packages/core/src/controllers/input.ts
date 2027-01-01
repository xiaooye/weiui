import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { type InputStrings, inputStrings, type LocalizedOptions, localized } from "../i18n";
import { createStore } from "../store";
import { type FieldController, fieldControlProps } from "./field";
import { type InputPurpose, inputPurposeAttributes, purposeOfType } from "./input-purpose";
import {
  baseController,
  type Controller,
  fieldValue,
  keyIs,
  type Live,
  live,
  prevent,
} from "./shared";

/** When each field took the focus, on the clock of its events. */
const focusedAt = new WeakMap<object, number>();
const timeOf = (event: WeiUIEvent) => Number((event as { timeStamp?: number }).timeStamp ?? 0);

/** The listener of Enter and Escape in a field, where its owner answers either. */
export function answerKeys(
  options: Pick<InputOptions, "onEnter" | "onEscape">,
  getValue: () => string,
  /** Enter is a new line of its own: Ctrl or ⌘ with it answers. */
  lines = false,
): WeiDOMProps["listeners"] {
  if (options.onEnter === undefined && options.onEscape === undefined) return {};
  return {
    focus: (event: WeiUIEvent) => {
      if (typeof event.currentTarget === "object" && event.currentTarget !== null)
        focusedAt.set(event.currentTarget, timeOf(event));
    },
    keydown: (event: WeiUIEvent) => {
      const { ctrlKey, metaKey } = event as { ctrlKey?: boolean; metaKey?: boolean };
      const answer =
        keyIs(event, "Enter") && (!lines || ctrlKey === true || metaKey === true)
          ? options.onEnter
          : keyIs(event, "Escape")
            ? options.onEscape
            : undefined;
      if (answer === undefined) return;
      prevent(event);
      // The dialog around it hears of Escape by the key too.
      (event as { stopPropagation?: () => void }).stopPropagation?.();
      // A key that is held answers once, and one pressed before the field had the focus (what opened
      // it, still down or pressed twice) not at all.
      const field = event.currentTarget;
      const since = typeof field === "object" && field !== null ? focusedAt.get(field) : undefined;
      const early = since !== undefined && timeOf(event) < since;
      if (!early && (event as { repeat?: boolean }).repeat !== true) answer(getValue());
    },
  };
}

export interface InputState {
  /** What the input holds, as far as the controller has been told. */
  value: string;
  /** A password input shows its text. */
  revealed: boolean;
}
export interface InputOptions extends LocalizedOptions<InputStrings> {
  /** The input's type. Give an accessor when it can change. */
  type?: Live<string | undefined>;
  /**
   * What the input is for, which sets its keyboard, Enter key and autofill defaults
   * (`INPUT_PURPOSES`): `"new-password"` for a password being chosen, `"one-time-code"`,
   * `"numeric"`… @default what `type` implies: `email`, `tel`, `url`, `search`, a password a
   * current one
   */
  purpose?: Live<InputPurpose | undefined>;
  defaultValue?: string;
  /** The owner's value, for an owner that holds it: what is shown, whatever has been typed. */
  value?: () => string | undefined;
  /** @remarks The maximum number of characters the input accepts. */
  maxLength?: Live<number | undefined>;
  /** Shows a clear button while the input has content. */
  clearable?: Live<boolean | undefined>;
  /** Shows a character count. */
  showCount?: Live<boolean | undefined>;
  /** A password input may show its text. */
  revealable?: Live<boolean | undefined>;
  /** The input's own ID, when its owner gave one. */
  id?: Live<string | undefined>;
  /** IDs of elements that describe the input, besides those of its field. */
  describedBy?: Live<string | undefined>;
  /** The owner's verdict on whether the input is invalid; without one, the field's. */
  invalid?: Live<boolean | undefined>;
  /** The owner's say on whether the input is disabled; without one, the field's. */
  disabled?: Live<boolean | undefined>;
  /** @remarks Allows reading and selecting the value while preventing edits. */
  readOnly?: Live<boolean | undefined>;
  /** The field the input sits in. */
  field?: Live<FieldController | undefined>;
  /**
   * Called when the clear button is pressed. The page's own input has to be emptied and told of it,
   * as a typed deletion would: that is the runtime's to do.
   */
  onClear?: () => void;
  /** Enter was pressed, not while a word is being composed: what it holds. The page does nothing else with the key then. */
  onEnter?: (value: string) => void;
  /** Escape was pressed: what it holds. A dialog around it stays open then. */
  onEscape?: (value: string) => void;
}
export interface InputController extends Controller<InputState> {
  /** What the input shows: the owner's value when it holds one, the typed one otherwise. */
  getValue(): string;
  setValue(value: string): void;
  /** Empties the input and asks the runtime to empty the page's. */
  clear(): void;
  toggleReveal(): void;
  isRevealed(): boolean;
  isInvalid(): boolean;
  isDisabled(): boolean;
  /** A password input with a toggle that shows or hides its text. */
  hasRevealToggle(): boolean;
  hasClearButton(): boolean;
  /** The type the input has now: a revealed password is plain text. */
  getType(): string | undefined;
  /** What the character count says: "3", or "3 / 10" against a limit. */
  getCountText(): string;
  /** The group that holds the input and its decorations. */
  getGroupProps(): WeiDOMProps;
  getInputProps(): WeiDOMProps;
  getClearProps(): WeiDOMProps;
  getRevealProps(): WeiDOMProps;
  getCountProps(): WeiDOMProps;
}

/** The text a native input reports, read from the input itself. */
export const textValueOf: (target: unknown) => string | undefined = fieldValue;

export function createInputController(options: InputOptions = {}): InputController {
  const store = createStore<InputState>({ value: options.defaultValue ?? "", revealed: false });
  const text = localized(inputStrings, options);
  const field = () => live(options.field);
  const type = () => live(options.type);
  const getValue = () => options.value?.() ?? store.getState().value;
  const setValue = (value: string) => {
    if (value !== store.getState().value) store.setState({ ...store.getState(), value });
  };
  const isInvalid = () => live(options.invalid) ?? field()?.getStatus().hasError ?? false;
  const isDisabled = () => live(options.disabled) ?? field()?.getStatus().disabled ?? false;
  const hasRevealToggle = () => !!live(options.revealable) && type() === "password";
  const hasClearButton = () =>
    !!live(options.clearable) && getValue().length > 0 && !isDisabled() && !live(options.readOnly);
  const toggleReveal = () =>
    store.setState({ ...store.getState(), revealed: !store.getState().revealed });
  const getType = () => (hasRevealToggle() && store.getState().revealed ? "text" : type());
  const clear = () => {
    setValue("");
    options.onClear?.();
  };
  return {
    ...baseController(store),
    getValue,
    setValue,
    clear,
    toggleReveal,
    isRevealed: () => store.getState().revealed,
    isInvalid,
    isDisabled,
    hasRevealToggle,
    hasClearButton,
    getType,
    getCountText: () => {
      return text.strings().count(getValue().length, live(options.maxLength), text.format());
    },
    getGroupProps: () => ({
      attributes: {
        ...semanticPart("input", "group", { disabled: isDisabled() }),
        "data-invalid": isInvalid() ? "" : undefined,
      },
    }),
    getInputProps: () => {
      const wired = fieldControlProps(field(), {
        id: live(options.id),
        describedBy: live(options.describedBy),
        invalid: live(options.invalid),
        disabled: live(options.disabled),
      });
      return {
        attributes: {
          ...inputPurposeAttributes(live(options.purpose) ?? purposeOfType(type())),
          ...semanticPart("input", "input", { disabled: isDisabled() }),
          ...wired.attributes,
          type: getType(),
          // The value "true" is what this input has always written.
          "data-invalid": isInvalid() ? "" : undefined,
        },
        listeners: {
          input: (event: WeiUIEvent) => {
            const typed = textValueOf(event.currentTarget);
            if (typed !== undefined) setValue(typed);
          },
          ...answerKeys(options, getValue),
        },
      };
    },
    getClearProps: () => ({
      attributes: {
        ...semanticPart("input", "clear"),
        type: "button",
        "aria-label": text.strings().clear,
        tabindex: -1,
      },
      listeners: { click: () => clear() },
    }),
    getRevealProps: () => ({
      attributes: {
        ...semanticPart("input", "reveal"),
        type: "button",
        // A toggle keeps its name as it is pressed (WAI-ARIA button pattern): `aria-pressed`
        // says whether the password shows.
        "aria-label": text.strings().showPassword,
        "aria-pressed": store.getState().revealed,
      },
      listeners: { click: () => toggleReveal() },
    }),
    getCountProps: () => ({
      attributes: { ...semanticPart("input", "count"), "aria-live": "polite" },
    }),
  };
}
