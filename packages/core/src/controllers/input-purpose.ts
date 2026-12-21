/*
 * What a text field tells the platform about itself, so that a phone shows the right keyboard and
 * Enter key and a password manager offers the right thing: `inputmode`, `enterkeyhint`,
 * `autocomplete`, `autocapitalize`, `autocorrect` and `spellcheck`, by what the field is for. These
 * are defaults: whatever the owner writes on the element wins. The table is the specification;
 * `src/__tests__/input-purpose.test.ts` holds every text-entry controller to it.
 */
import type { WeiAttributeValue } from "../dom";

/** What a text field is for. */
export type InputPurpose =
  | "text"
  | "email"
  | "tel"
  | "url"
  | "search"
  | "numeric"
  | "decimal"
  | "one-time-code"
  | "current-password"
  | "new-password"
  /** The search field of a widget that offers its own suggestions (a combobox, a palette). */
  | "suggestions";

/** The attributes a purpose sets; one it leaves out stays the platform's. */
export interface InputPurposeAttributes {
  readonly inputmode?: "text" | "email" | "tel" | "url" | "search" | "numeric" | "decimal";
  readonly enterkeyhint?: "enter" | "done" | "go" | "next" | "previous" | "search" | "send";
  readonly autocomplete?: string;
  readonly autocapitalize?: "none" | "sentences" | "words" | "characters";
  readonly autocorrect?: "on" | "off";
  readonly spellcheck?: "true" | "false";
}

/** Text a machine reads back exactly: no capitals, no corrections, no squiggles. */
const verbatim = { autocapitalize: "none", autocorrect: "off", spellcheck: "false" } as const;

export const INPUT_PURPOSES: Readonly<Record<InputPurpose, InputPurposeAttributes>> = {
  text: {},
  email: { inputmode: "email", autocomplete: "email", ...verbatim },
  tel: { inputmode: "tel", autocomplete: "tel", ...verbatim },
  url: { inputmode: "url", enterkeyhint: "go", autocomplete: "url", ...verbatim },
  search: { inputmode: "search", enterkeyhint: "search" },
  numeric: { inputmode: "numeric", ...verbatim },
  decimal: { inputmode: "decimal", ...verbatim },
  "one-time-code": { inputmode: "numeric", autocomplete: "one-time-code", ...verbatim },
  "current-password": { autocomplete: "current-password", ...verbatim },
  "new-password": { autocomplete: "new-password", ...verbatim },
  suggestions: {
    enterkeyhint: "search",
    autocomplete: "off",
    autocorrect: "off",
    spellcheck: "false",
  },
};

/** The purpose an input's `type` implies: `password` is a current one unless said otherwise. */
export function purposeOfType(type: string | undefined): InputPurpose {
  switch (type) {
    case "email":
    case "tel":
    case "url":
    case "search":
      return type;
    case "password":
      return "current-password";
    default:
      return "text";
  }
}

/** The attributes of `purpose`, ready to spread under an element's own. */
export function inputPurposeAttributes(
  purpose: InputPurpose,
): Readonly<Record<string, WeiAttributeValue>> {
  return { ...INPUT_PURPOSES[purpose] };
}
