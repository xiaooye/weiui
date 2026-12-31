import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { type LocalizedOptions, localized, type TextareaStrings, textareaStrings } from "../i18n";
import { createStore } from "../store";
import { type FieldController, fieldControlProps } from "./field";
import { answerKeys, textValueOf } from "./input";
import { baseController, type Controller, type Live, live } from "./shared";

export interface TextareaState {
  /** What the textarea holds, as far as the controller has been told. */
  value: string;
}
export interface TextareaOptions extends LocalizedOptions<TextareaStrings> {
  defaultValue?: string;
  /** The owner's value, for an owner that holds it: what is shown, whatever has been typed. */
  value?: () => string | undefined;
  /** @remarks The maximum number of characters the textarea accepts. */
  maxLength?: Live<number | undefined>;
  /** The textarea grows with its content, between `minRows` and `maxRows`. */
  autosize?: Live<boolean | undefined>;
  /** @remarks Minimum visible text rows. */
  minRows?: Live<number>;
  /** @remarks Maximum visible text rows when resizing to fit the value. */
  maxRows?: Live<number>;
  /** The textarea's own ID, when its owner gave one. */
  id?: Live<string | undefined>;
  /** IDs of elements that describe the textarea, besides those of its field. */
  describedBy?: Live<string | undefined>;
  /** The owner's verdict on whether the textarea is invalid; without one, the field's. */
  invalid?: Live<boolean | undefined>;
  /** The owner's say on whether the textarea is disabled; without one, the field's. */
  disabled?: Live<boolean | undefined>;
  /** The field the textarea sits in. */
  field?: Live<FieldController | undefined>;
  /** Ctrl or ⌘ and Enter were pressed: what it holds. Enter alone is a new line. */
  onEnter?: (value: string) => void;
  /** Escape was pressed: what it holds. A dialog around it stays open then. */
  onEscape?: (value: string) => void;
}
/** What the page says of a textarea, in pixels, for it to be fitted to its content. */
export interface TextareaMetrics {
  /** The height its content needs, as the page measured it with the height released. */
  scrollHeight: number;
  lineHeight: number;
  paddingY: number;
  borderY: number;
}
export interface TextareaFit {
  height: number;
  /** Whether the content outgrows the tallest the textarea may be: then it scrolls. */
  overflowY: "auto" | "hidden";
}
export interface TextareaController extends Controller<TextareaState> {
  getValue(): string;
  setValue(value: string): void;
  isAutosize(): boolean;
  isInvalid(): boolean;
  isDisabled(): boolean;
  /** What the character count says: "3", or "3 / 140" against a limit. */
  getCountText(): string;
  /** The height the textarea should have, from what the page measured. */
  fit(metrics: TextareaMetrics): TextareaFit;
  /** The wrapper that holds the textarea and its character count. */
  getWrapperProps(): WeiDOMProps;
  getTextareaProps(): WeiDOMProps;
  getCountProps(): WeiDOMProps;
}

export function createTextareaController(options: TextareaOptions = {}): TextareaController {
  const store = createStore<TextareaState>({ value: options.defaultValue ?? "" });
  const text = localized(textareaStrings, options);
  const field = () => live(options.field);
  const getValue = () => options.value?.() ?? store.getState().value;
  const setValue = (value: string) => {
    if (value !== store.getState().value) store.setState({ value });
  };
  const isInvalid = () => live(options.invalid) ?? field()?.getStatus().hasError ?? false;
  const isDisabled = () => live(options.disabled) ?? field()?.getStatus().disabled ?? false;
  const isAutosize = () => !!live(options.autosize);
  const minRows = () => live(options.minRows) ?? 2;
  const maxRows = () => live(options.maxRows) ?? 10;
  return {
    ...baseController(store),
    getValue,
    setValue,
    isAutosize,
    isInvalid,
    isDisabled,
    getCountText: () => {
      return text.strings().count(getValue().length, live(options.maxLength), text.format());
    },
    fit: ({ scrollHeight, lineHeight, paddingY, borderY }) => {
      const least = minRows() * lineHeight + paddingY + borderY;
      const most = maxRows() * lineHeight + paddingY + borderY;
      return {
        height: Math.min(Math.max(scrollHeight, least), most),
        overflowY: scrollHeight > most ? "auto" : "hidden",
      };
    },
    getWrapperProps: () => ({ attributes: semanticPart("textarea", "wrapper") }),
    getTextareaProps: () => {
      const wired = fieldControlProps(field(), {
        id: live(options.id),
        describedBy: live(options.describedBy),
        invalid: live(options.invalid),
        disabled: live(options.disabled),
      });
      return {
        attributes: {
          ...semanticPart("textarea", "textarea", { disabled: isDisabled() }),
          ...wired.attributes,
          // The value "true" is what this textarea has always written.
          "data-invalid": isInvalid() ? "" : undefined,
          // An owner's own `rows` stands.
          rows: isAutosize() ? minRows() : undefined,
        },
        listeners: {
          input: (event: WeiUIEvent) => {
            const typed = textValueOf(event.currentTarget);
            if (typed !== undefined) setValue(typed);
          },
          ...answerKeys(options, getValue, true),
        },
      };
    },
    getCountProps: () => ({
      attributes: { ...semanticPart("textarea", "count"), "aria-live": "polite" },
    }),
  };
}
