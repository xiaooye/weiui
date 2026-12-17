import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createStore } from "../store";
import { type FieldController, fieldControlProps } from "./field";
import { baseController, type Controller, type Live, live } from "./shared";

export interface InputState {
  /** What the input holds, as far as the controller has been told. */
  value: string;
  /** A password input shows its text. */
  revealed: boolean;
}
export interface InputOptions {
  /** The input's type. Give an accessor when it can change. */
  type?: Live<string | undefined>;
  defaultValue?: string;
  /** The owner's value, for an owner that holds it: what is shown, whatever has been typed. */
  value?: () => string | undefined;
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
  readOnly?: Live<boolean | undefined>;
  /** The field the input sits in. */
  field?: Live<FieldController | undefined>;
  /**
   * Called when the clear button is pressed. The page's own input has to be emptied and told of it,
   * as a typed deletion would: that is the runtime's to do.
   */
  onClear?: () => void;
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
export function textValueOf(target: unknown): string | undefined {
  return typeof target === "object" &&
    target !== null &&
    "value" in target &&
    typeof target.value === "string"
    ? target.value
    : undefined;
}

export function createInputController(options: InputOptions = {}): InputController {
  const store = createStore<InputState>({ value: options.defaultValue ?? "", revealed: false });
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
      const max = live(options.maxLength);
      return `${getValue().length}${max === undefined ? "" : ` / ${max}`}`;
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
          ...semanticPart("input", "input", { disabled: isDisabled() }),
          ...wired.attributes,
          type: getType(),
          // The value "true" is what this input has always written.
          "data-invalid": isInvalid() ? "true" : undefined,
        },
        listeners: {
          input: (event: WeiUIEvent) => {
            const typed = textValueOf(event.currentTarget);
            if (typed !== undefined) setValue(typed);
          },
        },
      };
    },
    getClearProps: () => ({
      attributes: {
        ...semanticPart("input", "clear"),
        type: "button",
        "aria-label": "Clear input",
        tabindex: -1,
      },
      listeners: { click: () => clear() },
    }),
    getRevealProps: () => ({
      attributes: {
        ...semanticPart("input", "reveal"),
        type: "button",
        "aria-label": store.getState().revealed ? "Hide password" : "Show password",
        "aria-pressed": store.getState().revealed,
      },
      listeners: { click: () => toggleReveal() },
    }),
    getCountProps: () => ({
      attributes: { ...semanticPart("input", "count"), "aria-live": "polite" },
    }),
  };
}
