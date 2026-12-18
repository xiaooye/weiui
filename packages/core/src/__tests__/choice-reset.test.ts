import { describe, expect, it, vi } from "vitest";
import { createCheckboxController, createSwitchController, watchChoiceReset } from "../index";

/** A change event from a native checkbox input, as far as the controller reads it. */
const changed = (checked: boolean) => ({ currentTarget: { checked } });

describe("choice: reset", () => {
  it("puts its own checked state back to the default, either way", () => {
    for (const defaultChecked of [true, false]) {
      const controller = createSwitchController({ id: "s", control: "input", defaultChecked });
      controller.getInputProps().listeners?.change?.(changed(!defaultChecked));
      expect(controller.isChecked()).toBe(!defaultChecked);

      controller.reset();
      expect(controller.isChecked()).toBe(defaultChecked);
      expect(controller.getState().checked).toBe(defaultChecked);
      expect(controller.getInputProps().attributes).toMatchObject({
        checked: defaultChecked,
        "data-state": defaultChecked ? "checked" : "unchecked",
      });
    }
  });

  it("puts the mixed state back too, and the default is its start, not the latest state", () => {
    const controller = createCheckboxController({ id: "c", defaultIndeterminate: true });
    controller.toggle();
    controller.toggle();
    expect(controller.getState()).toEqual({ checked: false, indeterminate: false });

    controller.reset();
    expect(controller.getState()).toEqual({ checked: false, indeterminate: true });
    expect(controller.getControlProps().attributes).toMatchObject({
      "aria-checked": "mixed",
      "data-state": "indeterminate",
    });
  });

  it("reports nothing, as a native reset dispatches no change event", () => {
    const onCheckedChange = vi.fn();
    const controller = createCheckboxController({ id: "c", onCheckedChange });
    controller.toggle();
    onCheckedChange.mockClear();

    controller.reset();
    expect(controller.isChecked()).toBe(false);
    expect(onCheckedChange).not.toHaveBeenCalled();
  });

  it("leaves a state the owner holds as the owner has it", () => {
    const onCheckedChange = vi.fn();
    let owned: boolean | undefined = true;
    const controller = createCheckboxController({
      id: "c",
      checked: () => owned,
      indeterminate: () => true,
      onCheckedChange,
    });

    controller.reset();
    expect(controller.isChecked()).toBe(true);
    expect(controller.isIndeterminate()).toBe(true);
    expect(onCheckedChange).not.toHaveBeenCalled();

    // Once the owner lets go, what shows is the controller's own state: its default.
    owned = undefined;
    expect(controller.isChecked()).toBe(false);
  });

  it("resets a disabled choice, as a form resets a disabled input", () => {
    let disabled = false;
    const controller = createCheckboxController({ id: "c", disabled: () => disabled });
    controller.toggle();
    disabled = true;

    controller.reset();
    expect(controller.isChecked()).toBe(false);
  });

  it("notifies subscribers only when its own state changes", () => {
    const controller = createCheckboxController({ id: "c", defaultChecked: true });
    const listener = vi.fn();
    controller.subscribe(listener);

    controller.reset();
    expect(listener).not.toHaveBeenCalled();

    controller.toggle();
    listener.mockClear();
    controller.reset();
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener).toHaveBeenCalledWith({ checked: true, indeterminate: false });
  });
});

describe("watchChoiceReset", () => {
  /** A native checkbox in a form, as far as a reset touches them. */
  function inForm() {
    const listeners = new Set<(event: { defaultPrevented: boolean }) => void>();
    const form = {
      addEventListener: (_: string, listener: (event: { defaultPrevented: boolean }) => void) =>
        listeners.add(listener),
      removeEventListener: (_: string, listener: (event: { defaultPrevented: boolean }) => void) =>
        listeners.delete(listener),
    };
    const input = {
      form,
      checked: true,
      defaultChecked: false,
      indeterminate: true,
      ownerDocument: { getElementById: () => null },
      closest: () => null,
    };
    const reset = (defaultPrevented = false) => {
      for (const listener of [...listeners]) listener({ defaultPrevented });
    };
    return { input, reset, listeners };
  }

  it("puts the choice and its input back as the form resets, unless the reset was cancelled", () => {
    const controller = createCheckboxController({ id: "c", defaultChecked: true });
    controller.toggle();
    const { input, reset, listeners } = inForm();
    const stop = watchChoiceReset(controller, input as never);
    reset(true);
    expect(controller.isChecked()).toBe(false);
    reset();
    expect(controller.isChecked()).toBe(true);
    expect(input).toMatchObject({ checked: true, defaultChecked: true, indeterminate: false });
    stop();
    expect(listeners.size).toBe(0);
  });
});
