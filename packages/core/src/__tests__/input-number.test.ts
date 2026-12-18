import { describe, expect, it, vi } from "vitest";
import { createInputNumberController, type InputNumberOptions } from "../index";

function inputNumber(options: Partial<InputNumberOptions> = {}) {
  return createInputNumberController({ id: "n", ...options });
}

function press(controller: ReturnType<typeof inputNumber>, key: string) {
  const event = { key, preventDefault: vi.fn() };
  controller.getInputProps().listeners?.keydown?.(event);
  return event;
}

describe("input number: keyboard", () => {
  it("steps with the arrows, ten steps with Page Up and Down, and goes to a bound", () => {
    const onValueChange = vi.fn();
    const controller = inputNumber({ defaultValue: 5, step: 2, min: 0, max: 50, onValueChange });
    expect(press(controller, "ArrowUp").preventDefault).toHaveBeenCalled();
    expect(controller.getValue()).toBe(7);
    press(controller, "ArrowDown");
    expect(controller.getValue()).toBe(5);
    press(controller, "PageUp");
    expect(controller.getValue()).toBe(25);
    press(controller, "PageDown");
    expect(controller.getValue()).toBe(5);
    press(controller, "End");
    expect(controller.getValue()).toBe(50);
    press(controller, "PageUp");
    expect(controller.getValue()).toBe(50);
    press(controller, "Home");
    expect(controller.getValue()).toBe(0);
    expect(onValueChange).toHaveBeenCalledTimes(7);
    expect(press(controller, "Enter").preventDefault).not.toHaveBeenCalled();
  });

  it("leaves Home and End to the field when there is no bound to go to", () => {
    const controller = inputNumber({ defaultValue: 5 });
    expect(press(controller, "Home").preventDefault).not.toHaveBeenCalled();
    expect(press(controller, "End").preventDefault).not.toHaveBeenCalled();
    expect(controller.getValue()).toBe(5);
  });

  it("adds steps of a fraction without the float's noise", () => {
    const controller = inputNumber({ defaultValue: 0.1, step: 0.2 });
    press(controller, "ArrowUp");
    expect(controller.getValue()).toBe(0.3);
    expect(controller.getText()).toBe("0.3");
  });

  it("does nothing while disabled", () => {
    const onValueChange = vi.fn();
    const controller = inputNumber({ disabled: true, onValueChange });
    expect(press(controller, "ArrowUp").preventDefault).not.toHaveBeenCalled();
    controller.getIncrementTriggerProps().listeners?.click?.({});
    controller.input("4");
    expect(onValueChange).not.toHaveBeenCalled();
    expect(controller.getText()).toBe("0");
  });
});

describe("input number: triggers", () => {
  it("step the number, within bounds", () => {
    const onValueChange = vi.fn();
    const controller = inputNumber({ defaultValue: 9, max: 10, min: 0, step: 5, onValueChange });
    controller.getIncrementTriggerProps().listeners?.click?.({});
    expect(onValueChange).toHaveBeenLastCalledWith(10);
    controller.getDecrementTriggerProps().listeners?.click?.({});
    controller.getDecrementTriggerProps().listeners?.click?.({});
    controller.getDecrementTriggerProps().listeners?.click?.({});
    expect(onValueChange).toHaveBeenLastCalledWith(0);
  });

  it("are disabled at their bound, and are not in the tab order", () => {
    const top = inputNumber({ defaultValue: 10, max: 10 });
    expect(top.getIncrementTriggerProps().attributes).toMatchObject({
      type: "button",
      "aria-label": "Increment",
      tabindex: -1,
      disabled: true,
    });
    expect(top.getDecrementTriggerProps().attributes).toMatchObject({
      "aria-label": "Decrement",
      disabled: false,
    });
    expect(inputNumber({ min: 0 }).getDecrementTriggerProps().attributes?.disabled).toBe(true);
    // A bound whose accessor gives none is no bound.
    const open = inputNumber({ min: () => undefined, max: () => undefined });
    expect(open.getDecrementTriggerProps().attributes?.disabled).toBe(false);
    expect(open.getInputProps().attributes?.["aria-valuemin"]).toBeUndefined();
    expect(inputNumber({ disabled: true }).getIncrementTriggerProps().attributes?.disabled).toBe(
      true,
    );
  });
});

describe("input number: typing", () => {
  it("keeps the text as typed, and sets the number once the text reads as one", () => {
    const onValueChange = vi.fn();
    const controller = inputNumber({ onValueChange });
    for (const text of ["", "-", "-.", "-1", "-1.", "-1.5"]) controller.input(text);
    expect(onValueChange.mock.calls).toEqual([[-1], [-1.5]]);
    expect(controller.getText()).toBe("-1.5");
    controller.input("12.");
    expect(controller.getText()).toBe("12.");
    expect(controller.getValue()).toBe(-1.5);
  });

  it("keeps a typed number within bounds, while the text stays as typed until the field is left", () => {
    const onValueChange = vi.fn();
    const controller = inputNumber({ max: 100, onValueChange });
    controller.input("150");
    expect(onValueChange).toHaveBeenLastCalledWith(100);
    expect(controller.getText()).toBe("150");
    controller.getInputProps().listeners?.blur?.({});
    expect(controller.getText()).toBe("100");
  });

  it("shows the number again when typing ends without one", () => {
    const controller = inputNumber({ defaultValue: 7 });
    controller.input("-");
    expect(controller.getInputProps().attributes?.value).toBe("-");
    controller.endEditing();
    expect(controller.getInputProps().attributes?.value).toBe("7");
  });

  it("shows a stepped number, not the text typed before", () => {
    const controller = inputNumber({ defaultValue: 1 });
    controller.input("4.");
    press(controller, "ArrowUp");
    expect(controller.getText()).toBe("2");
  });
});

describe("input number: who holds the value", () => {
  it("shows the owner's number and only asks, when the owner holds it", () => {
    let held = 5;
    const onValueChange = vi.fn();
    const controller = inputNumber({ value: () => held, onValueChange });
    const before = controller.getState();
    press(controller, "ArrowUp");
    expect(onValueChange).toHaveBeenLastCalledWith(6);
    expect(controller.getText()).toBe("5");
    expect(controller.getState()).toBe(before);
    held = 6;
    expect(controller.getInputProps().attributes).toMatchObject({
      value: "6",
      "aria-valuenow": 6,
    });
  });

  it("follows the owner's number while nothing is being typed, and keeps the typing otherwise", () => {
    let held = 5;
    const controller = inputNumber({ value: () => held });
    expect(controller.getText()).toBe("5");
    held = 6;
    expect(controller.getText()).toBe("6");
    controller.input("8.");
    held = 3;
    expect(controller.getText()).toBe("8.");
    controller.endEditing();
    expect(controller.getText()).toBe("3");
  });
});

describe("input number: formatting and ARIA", () => {
  it("formats the number for its locale, and reads the format when it needs it", () => {
    let locale: string | undefined;
    const controller = inputNumber({
      defaultValue: 1234.5,
      formatOptions: { style: "decimal" },
      locale: () => locale,
    });
    expect(controller.getText()).toBe("1,234.5");
    locale = "de-DE";
    expect(controller.getText()).toBe("1.234,5");
    expect(controller.format(2)).toBe("2");
    expect(inputNumber({ defaultValue: 1234.5 }).getText()).toBe("1234.5");
  });

  it("is a spin button with its bounds, where it has them", () => {
    expect(
      inputNumber({ defaultValue: 5, min: 0, max: 10 }).getInputProps().attributes,
    ).toMatchObject({
      type: "text",
      // Whole steps: the digits alone. A fraction asks for the decimal separator too.
      inputmode: "numeric",
      role: "spinbutton",
      "aria-label": "Number input",
      "aria-valuenow": 5,
      "aria-valuemin": 0,
      "aria-valuemax": 10,
      "data-wui-component": "input-number",
      "data-part": "input",
    });
    const open = inputNumber().getInputProps().attributes;
    expect(open?.["aria-valuemin"]).toBeUndefined();
    expect(open?.["aria-valuemax"]).toBeUndefined();
    expect(open?.["aria-valuetext"]).toBeUndefined();
  });

  it("speaks the number in words: its own, or the formatted number", () => {
    const formatted = inputNumber({
      defaultValue: 5,
      formatOptions: { style: "currency", currency: "USD" },
    });
    expect(formatted.getInputProps().attributes?.["aria-valuetext"]).toBe("$5.00");
    const worded = inputNumber({
      defaultValue: 5,
      formatOptions: { style: "currency", currency: "USD" },
      formatValueText: (value) => `${value} US dollars`,
    });
    expect(worded.getInputProps().attributes?.["aria-valuetext"]).toBe("5 US dollars");
  });

  it("marks a disabled control and its field", () => {
    const controller = inputNumber({ disabled: true });
    expect(controller.getRootProps().attributes).toMatchObject({
      "data-disabled": "",
      "data-part": "root",
    });
    expect(controller.getInputProps().attributes).toMatchObject({ disabled: true });
    expect(inputNumber().getRootProps().attributes?.["data-disabled"]).toBeUndefined();
  });
});

describe("input number: its name and its form", () => {
  it("is named by its owner, by reference, or by the strings table", () => {
    expect(inputNumber({ label: "Quantity" }).getInputProps().attributes).toMatchObject({
      "aria-label": "Quantity",
    });
    const referenced = inputNumber({ labelledBy: "qty-label" }).getInputProps().attributes;
    expect(referenced?.["aria-labelledby"]).toBe("qty-label");
    expect(referenced?.["aria-label"]).toBeUndefined();
    expect(inputNumber().getInputProps().attributes?.["aria-label"]).toBe("Number input");
    // Its field's label names it, through the input's ID: no name of its own on top.
    expect(inputNumber({ label: null }).getInputProps().attributes?.["aria-label"]).toBeUndefined();
  });

  it("gives its input an ID of its own, or the one its owner gives", () => {
    expect(inputNumber().getInputProps().attributes?.id).toBe("n-input");
    expect(inputNumber({ inputId: "qty" }).getInputProps().attributes?.id).toBe("qty");
  });

  it("goes back to its first number on reset, and drops what was being typed", () => {
    const onValueChange = vi.fn();
    const controller = inputNumber({ defaultValue: 2, onValueChange });
    press(controller, "ArrowUp");
    controller.input("7.");
    controller.reset();
    expect(controller.getValue()).toBe(2);
    expect(controller.getText()).toBe("2");
    expect(onValueChange).toHaveBeenLastCalledWith(2);
  });

  it("leaves a number the owner holds to the owner on reset, and asks for the first one", () => {
    const onValueChange = vi.fn();
    const controller = inputNumber({ defaultValue: 2, value: () => 9, onValueChange });
    controller.reset();
    expect(controller.getValue()).toBe(9);
    expect(onValueChange).toHaveBeenCalledWith(2);
  });
});
