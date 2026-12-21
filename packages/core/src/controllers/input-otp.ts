import {
  isPartElement,
  ownParts,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import { type InputOTPStrings, inputOTPStrings, type LocalizedOptions, localized } from "../i18n";
import { createStore } from "../store";
import type { FieldController } from "./field";
import { inputPurposeAttributes } from "./input-purpose";
import { baseController, type Controller, keyIs, type Live, live, prevent } from "./shared";

/** Which characters a slot takes: digits, letters and digits, or whatever one-character rule says. */
export type OtpPattern = "numeric" | "alphanumeric" | RegExp;

export interface InputOTPState {
  /**
   * The characters entered, as far as the controller holds them, slot by slot: a slot left empty
   * between two filled ones is a space.
   */
  value: string;
  /** The slot that has focus, or `undefined` while none does. */
  active: number | undefined;
}
export interface InputOTPOptions extends LocalizedOptions<InputOTPStrings> {
  /** The group's ID: what a form sends a person back to. (Added 2026-12-17.) */
  id?: string;
  /** How many slots there are. Give an accessor when it can change. @default 6 */
  length?: Live<number>;
  defaultValue?: string;
  /** The owner's value, for an owner that holds it: what is shown, whatever has been typed. */
  value?: () => string | undefined;
  /** @remarks The character pattern accepted for the verification code. */
  pattern?: Live<OtpPattern | undefined>;
  /** Sizes of the visual groups the slots fall into, as `[3, 3]`. */
  groups?: Live<readonly number[] | undefined>;
  /** @remarks Prevents editing the verification code. */
  disabled?: Live<boolean | undefined>;
  /**
   * Called with the new value whenever an entry changes it: the characters of the filled slots, in
   * order. An owner that holds the value holds it so, without the empty slots: a slot cleared
   * between two filled ones closes up when the owner gives the value back.
   */
  onValueChange?: (value: string) => void;
  /** Called with the whole value when an entry fills every slot. */
  onComplete?: (value: string) => void;
  /**
   * Names the group of slots. @default its field's label, where it sits in a field that renders
   * one; else the strings table's `inputOTP.label`
   */
  label?: Live<string | undefined>;
  /** The field the code sits in: its label names the group, unless the owner gives a `label`. */
  field?: Live<FieldController | null | undefined>;
}
export interface InputOTPController extends Controller<InputOTPState> {
  /** The characters of the filled slots: the owner's when it holds them, the controller's own otherwise. */
  getValue(): string;
  getLength(): number;
  /** Whether a separator is drawn after the slot at `index`. */
  hasSeparatorAfter(index: number): boolean;
  getRootProps(): WeiDOMProps;
  getSlotProps(index: number): WeiDOMProps;
  getSeparatorProps(): WeiDOMProps;
  /**
   * Goes back to the first code (`defaultValue`), as its form's reset does. A code the owner holds
   * stays the owner's: the first code is only asked for.
   */
  reset(): void;
}

/** An empty slot among the characters of a value held here. */
const GAP = " ";

const PATTERNS: Readonly<Record<"numeric" | "alphanumeric", RegExp>> = {
  numeric: /^[0-9]$/,
  alphanumeric: /^[0-9a-zA-Z]$/,
};

function ruleFor(pattern: OtpPattern | undefined): RegExp {
  if (pattern instanceof RegExp) return pattern;
  return PATTERNS[pattern ?? "numeric"] ?? PATTERNS.numeric;
}

/** What Core reads of a slot's native input, and of a paste event. */
interface SlotFields {
  value?: unknown;
  select?: () => void;
}
interface PasteFields {
  clipboardData?: { getData?: (type: string) => unknown } | null;
}

/** The slots of the code that `event` happened in, in order. */
function slotsOf(event: WeiUIEvent) {
  const slot = event.currentTarget;
  const root = isPartElement(slot) ? slot.closest(partSelector("input-otp", "root")) : undefined;
  return isPartElement(root) ? ownParts(root, "input-otp", "slot") : [];
}

export function createInputOTPController(options: InputOTPOptions = {}): InputOTPController {
  const text = localized(inputOTPStrings, options);
  const length = () => Math.max(0, live(options.length) ?? 6);
  const initial = (options.defaultValue ?? "").slice(0, length());
  const store = createStore<InputOTPState>({ value: initial, active: undefined });
  /** What the slots hold, one character or none (a space) for each position that has one. */
  const held = () => {
    const owned = options.value?.();
    return owned === undefined ? store.getState().value : owned.slice(0, length());
  };
  const slotsHeld = (): string[] =>
    Array.from({ length: length() }, (_, index) => {
      const char = held()[index];
      return char === undefined || char === GAP ? "" : char;
    });
  const getValue = () => slotsHeld().join("");
  const rule = () => ruleFor(live(options.pattern));
  const disabled = () => live(options.disabled) ?? false;
  const setActive = (active: number | undefined) => {
    if (active !== store.getState().active) store.setState({ ...store.getState(), active });
  };
  /** Takes a new value as the owner's input: its own state unless the owner holds the value. */
  const update = (slots: readonly string[]) => {
    const filled = slots.slice(0, length()).join("");
    if (options.value?.() === undefined) {
      const kept = slots
        .slice(0, length())
        .map((char) => char || GAP)
        .join("")
        .trimEnd();
      store.setState({ ...store.getState(), value: kept });
    }
    options.onValueChange?.(filled);
    if (filled.length === length() && options.onComplete) options.onComplete(filled);
  };
  const focusSlot = (event: WeiUIEvent, index: number) => slotsOf(event)[index]?.focus();
  const separators = (): ReadonlySet<number> => {
    const after = new Set<number>();
    const groups = live(options.groups);
    if (groups && groups.length > 1) {
      let sum = 0;
      for (const size of groups.slice(0, -1)) {
        sum += size;
        after.add(sum - 1);
      }
    }
    return after;
  };
  return {
    ...baseController(store),
    getValue,
    getLength: length,
    hasSeparatorAfter: (index) => separators().has(index),
    // Not an entry: the first code is no completion to report.
    reset: () => {
      if (options.value?.() === undefined) store.setState({ ...store.getState(), value: initial });
      options.onValueChange?.(initial.replaceAll(GAP, ""));
    },
    getRootProps: () => {
      const own = live(options.label);
      const field = live(options.field);
      // No `<label for>` names a group: a field's label names it by reference.
      const byField = own === undefined && field?.getStatus().labelled === true;
      return {
        attributes: {
          ...semanticPart("input-otp", "root", { disabled: disabled() }),
          ...(options.id === undefined ? {} : { id: options.id }),
          role: "group",
          "aria-labelledby": byField ? field.getIds().label : undefined,
          "aria-label": byField ? undefined : (own ?? text.strings().label),
        },
      };
    },
    getSeparatorProps: () => ({
      attributes: { ...semanticPart("input-otp", "separator"), "aria-hidden": true },
    }),
    getSlotProps: (index) => {
      const pattern = live(options.pattern);
      return {
        attributes: {
          ...semanticPart("input-otp", "slot", {
            disabled: disabled(),
            highlighted: store.getState().active === index,
          }),
          ...inputPurposeAttributes("one-time-code"),
          type: "text",
          inputmode: pattern === "alphanumeric" || pattern instanceof RegExp ? "text" : "numeric",
          maxlength: 1,
          value: slotsHeld()[index] ?? "",
          disabled: disabled() || undefined,
          "aria-label": text.strings().digit(index + 1, length(), text.format()),
          autocomplete: index === 0 ? "one-time-code" : undefined,
        },
        listeners: {
          input: (event) => {
            const field = event.currentTarget as SlotFields | null;
            const typed = field?.value;
            const char = typeof typed === "string" ? typed.slice(-1) : "";
            // A space is no character: it stands for an empty slot. A character turned away leaves
            // the field as it was, on a page that does not render the slot again for it.
            if (char.trim() === "" || !rule().test(char)) {
              if (field && typeof typed === "string") field.value = slotsHeld()[index] ?? "";
              return;
            }
            const slots = slotsHeld();
            slots[index] = char;
            update(slots);
            if (index + 1 < length()) focusSlot(event, index + 1);
          },
          keydown: (event) => {
            if (keyIs(event, "Backspace")) {
              const slots = slotsHeld();
              if (slots[index]) {
                slots[index] = "";
                update(slots);
              } else if (index > 0) {
                slots[index - 1] = "";
                update(slots);
                focusSlot(event, index - 1);
              }
            } else if (keyIs(event, "ArrowLeft") && index > 0) {
              prevent(event);
              focusSlot(event, index - 1);
            } else if (keyIs(event, "ArrowRight") && index < length() - 1) {
              prevent(event);
              focusSlot(event, index + 1);
            }
          },
          paste: (event) => {
            prevent(event);
            const data = (event as WeiUIEvent & PasteFields).clipboardData;
            const pasted = data?.getData?.("text");
            const text = (typeof pasted === "string" ? pasted : "")
              .replace(/\s/g, "")
              .slice(0, length());
            // Only the characters the pattern takes are kept.
            const accepted = text
              .split("")
              .filter((char) => rule().test(char))
              .join("")
              .slice(0, length());
            update(accepted.split(""));
            focusSlot(event, Math.min(accepted.length, length() - 1));
          },
          focus: (event) => {
            setActive(index);
            // A slot holds one character: focusing it selects that character, so typing replaces it.
            const slot = event.currentTarget as SlotFields | null;
            slot?.select?.();
          },
          blur: () => {
            if (store.getState().active === index) setActive(undefined);
          },
        },
      };
    },
  };
}
