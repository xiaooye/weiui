import { describe, expect, it } from "vitest";
import { createPromptInputController } from "../ai";
import {
  createComboboxController,
  createCommandPaletteController,
  createInputController,
  createInputNumberController,
  createInputOTPController,
  createMultiSelectController,
  INPUT_PURPOSES,
  type InputPurpose,
  numberInputMode,
  purposeOfType,
} from "../index";

/*
 * THE SPECIFICATION of what a text field tells the platform, per purpose. A change here is a change
 * to how every WeiUI field behaves on a phone and with a password manager: make it deliberately.
 * "—" is an attribute left to the platform.
 */
const SPEC: Record<InputPurpose, [string, string, string, string, string, string]> = {
  //                  inputmode   enterkeyhint  autocomplete         autocapitalize autocorrect spellcheck
  text: ["—", "—", "—", "—", "—", "—"],
  email: ["email", "—", "email", "none", "off", "false"],
  tel: ["tel", "—", "tel", "none", "off", "false"],
  url: ["url", "go", "url", "none", "off", "false"],
  search: ["search", "search", "—", "—", "—", "—"],
  numeric: ["numeric", "—", "—", "none", "off", "false"],
  decimal: ["decimal", "—", "—", "none", "off", "false"],
  "one-time-code": ["numeric", "—", "one-time-code", "none", "off", "false"],
  "current-password": ["—", "—", "current-password", "none", "off", "false"],
  "new-password": ["—", "—", "new-password", "none", "off", "false"],
  suggestions: ["—", "search", "off", "—", "off", "false"],
};

const NAMES = [
  "inputmode",
  "enterkeyhint",
  "autocomplete",
  "autocapitalize",
  "autocorrect",
  "spellcheck",
] as const;

/** An element's purpose attributes, in the table's form. */
function row(attributes: object | undefined) {
  const held = attributes as Readonly<Record<string, unknown>> | undefined;
  return NAMES.map((name) => (held?.[name] === undefined ? "—" : String(held[name])));
}

describe("input purposes", () => {
  it("is the table, purpose by purpose, and nothing besides", () => {
    expect(Object.keys(INPUT_PURPOSES).sort()).toEqual(Object.keys(SPEC).sort());
    for (const [purpose, expected] of Object.entries(SPEC))
      expect(row(INPUT_PURPOSES[purpose as InputPurpose]), purpose).toEqual(expected);
  });

  it("takes a purpose from an input's type, and a password as a current one", () => {
    const cases: [string | undefined, InputPurpose][] = [
      [undefined, "text"],
      ["text", "text"],
      ["email", "email"],
      ["tel", "tel"],
      ["url", "url"],
      ["search", "search"],
      ["password", "current-password"],
      ["number", "text"],
    ];
    for (const [type, purpose] of cases) expect(purposeOfType(type), String(type)).toBe(purpose);
  });

  it("is what an input renders: by its type, or by the purpose it is given", () => {
    for (const type of ["email", "tel", "url", "search", "password"]) {
      const input = createInputController({ type });
      expect(row(input.getInputProps().attributes), type).toEqual(SPEC[purposeOfType(type)]);
    }
    for (const purpose of Object.keys(SPEC) as InputPurpose[]) {
      const input = createInputController({ type: "text", purpose });
      expect(row(input.getInputProps().attributes), purpose).toEqual(SPEC[purpose]);
    }
  });

  it("gives the search field of every widget with its own suggestions the suggestions row", () => {
    const fields = {
      combobox: createComboboxController({ id: "c", items: [] }).getInputProps(),
      commandPalette: createCommandPaletteController({ id: "p", items: [] }).getInputProps(),
      multiSelect: createMultiSelectController({ id: "m", items: [] }).getInputProps(),
    };
    for (const [name, props] of Object.entries(fields))
      expect(row(props.attributes), name).toEqual(SPEC.suggestions);
  });

  it("gives a one-time code's slots its row, and only the first the autofill", () => {
    const otp = createInputOTPController({ length: 4 });
    expect(row(otp.getSlotProps(0).attributes)).toEqual(SPEC["one-time-code"]);
    const rest = [...SPEC["one-time-code"]];
    rest[2] = "—";
    expect(row(otp.getSlotProps(3).attributes)).toEqual(rest);
  });

  it("shows a number input digits alone for whole steps, and a decimal point otherwise", () => {
    expect(numberInputMode(1, undefined, "en-US")).toBe("numeric");
    expect(numberInputMode(5, undefined, "en-US")).toBe("numeric");
    expect(numberInputMode(0.1, undefined, "en-US")).toBe("decimal");
    expect(numberInputMode(1, { minimumFractionDigits: 2 }, "en-US")).toBe("decimal");
    expect(
      createInputNumberController({ id: "n", step: 0.5 }).getInputProps().attributes?.inputmode,
    ).toBe("decimal");
  });

  it("has a prompt's Enter key send only when Enter sends", () => {
    const hint = (submitKey: "enter" | "mod-enter") =>
      createPromptInputController({ id: "p", onSubmit: () => {}, submitKey }).getTextareaProps()
        .attributes?.enterkeyhint;
    expect(hint("enter")).toBe("send");
    expect(hint("mod-enter")).toBe("enter");
  });
});
