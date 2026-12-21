import { describe, expect, it, vi } from "vitest";
import { createFieldController, createInputController } from "../index";

const typed = (value: string) => ({ currentTarget: { value } });

describe("input: value, count and clear", () => {
  it("follows what is typed, and counts it against a limit", () => {
    const input = createInputController({ defaultValue: "hi", maxLength: 10 });
    expect(input.getCountText()).toBe("2 / 10");
    input.getInputProps().listeners?.input?.(typed("hello"));
    expect(input.getValue()).toBe("hello");
    expect(input.getCountText()).toBe("5 / 10");
    expect(createInputController({ defaultValue: "abc" }).getCountText()).toBe("3");
  });

  it("shows the owner's value when it holds one, whatever is typed", () => {
    const input = createInputController({ value: () => "owned" });
    input.getInputProps().listeners?.input?.(typed("typed"));
    expect(input.getValue()).toBe("owned");
  });

  it("offers a clear button while there is something to clear, and the input can be edited", () => {
    let disabled: boolean | undefined;
    let readOnly = false;
    const input = createInputController({
      clearable: true,
      defaultValue: "x",
      disabled: () => disabled,
      readOnly: () => readOnly,
    });
    expect(input.hasClearButton()).toBe(true);
    disabled = true;
    expect(input.hasClearButton()).toBe(false);
    disabled = undefined;
    readOnly = true;
    expect(input.hasClearButton()).toBe(false);
    expect(createInputController({ clearable: true }).hasClearButton()).toBe(false);
    expect(createInputController({ defaultValue: "x" }).hasClearButton()).toBe(false);
  });

  it("clears: empties its value and asks the runtime to empty the page's input", () => {
    const onClear = vi.fn();
    const input = createInputController({ clearable: true, defaultValue: "x", onClear });
    const clear = input.getClearProps();
    expect(clear.attributes).toMatchObject({
      type: "button",
      "aria-label": "Clear input",
      tabindex: -1,
    });
    clear.listeners?.click?.({});
    expect(input.getValue()).toBe("");
    expect(onClear).toHaveBeenCalledTimes(1);
  });
});

describe("input: revealing a password", () => {
  it("toggles between password and text, and says so by its state, never by its name", () => {
    const input = createInputController({ type: "password", revealable: true });
    expect(input.hasRevealToggle()).toBe(true);
    expect(input.getInputProps().attributes?.type).toBe("password");
    expect(input.getRevealProps().attributes).toMatchObject({
      "aria-label": "Show password",
      "aria-pressed": false,
    });
    input.getRevealProps().listeners?.click?.({});
    expect(input.getInputProps().attributes?.type).toBe("text");
    // A toggle's name stays as it is pressed (WAI-ARIA button pattern): its state says the rest.
    expect(input.getRevealProps().attributes).toMatchObject({
      "aria-label": "Show password",
      "aria-pressed": true,
    });
  });

  it("has no toggle on another type, or unless asked", () => {
    expect(createInputController({ type: "text", revealable: true }).hasRevealToggle()).toBe(false);
    expect(createInputController({ type: "password" }).hasRevealToggle()).toBe(false);
  });
});

describe("input: its field", () => {
  it("takes its ID, what describes it and its verdicts from the field it sits in", () => {
    const field = createFieldController({
      id: "f",
      hasDescription: true,
      error: "Bad",
      disabled: true,
    });
    const input = createInputController({ field, describedBy: "mine" });
    expect(input.getInputProps().attributes).toMatchObject({
      id: "f-input",
      "aria-describedby": "mine f-desc f-error",
      "aria-invalid": true,
      "data-invalid": "",
      disabled: true,
    });
    expect(input.isInvalid()).toBe(true);
    expect(input.isDisabled()).toBe(true);
    expect(input.getGroupProps().attributes?.["data-invalid"]).toBe("");
  });

  it("lets its own owner say otherwise", () => {
    const field = createFieldController({ id: "f", error: "Bad", disabled: true });
    const input = createInputController({ field, id: "mine", invalid: false, disabled: false });
    expect(input.getInputProps().attributes).toMatchObject({
      id: "mine",
      "aria-invalid": undefined,
      "data-invalid": undefined,
      disabled: undefined,
    });
  });

  it("stands alone: what its owner said, and nothing of a field", () => {
    const input = createInputController({ describedBy: "hint", invalid: true });
    expect(input.getInputProps().attributes).toMatchObject({
      "aria-describedby": "hint",
      "aria-invalid": true,
      "data-invalid": "",
    });
  });
});
