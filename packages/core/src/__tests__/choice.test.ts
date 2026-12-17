import { describe, expect, it, vi } from "vitest";
import { createCheckboxController, createSwitchController } from "../index";

/** A change event from a native checkbox input, as far as the controller reads it. */
const changed = (checked: boolean) => ({ currentTarget: { checked } });

describe("choice: the element control (the default)", () => {
  it("keeps its output: the root carries the ID, the control states its checked state", () => {
    const controller = createCheckboxController({ id: "c" });
    expect(controller.getRootProps().attributes).toEqual({
      "data-wui-component": "checkbox",
      "data-part": "root",
      "data-state": "unchecked",
      id: "c",
    });
    expect(controller.getControlProps().attributes).toEqual({
      "data-wui-component": "checkbox",
      "data-part": "control",
      "data-state": "unchecked",
      role: "checkbox",
      tabindex: 0,
      "aria-checked": false,
      "aria-disabled": undefined,
    });
    controller.getControlProps().listeners?.keydown?.({ key: " ", preventDefault: vi.fn() });
    expect(controller.getHiddenInputProps("terms").attributes).toMatchObject({
      checked: true,
      name: "terms",
      disabled: undefined,
    });
  });

  it("does nothing while disabled, and reads `disabled` when it is asked", () => {
    let disabled = true;
    const onCheckedChange = vi.fn();
    const controller = createCheckboxController({
      id: "c",
      disabled: () => disabled,
      onCheckedChange,
    });
    controller.toggle();
    expect(controller.isChecked()).toBe(false);
    expect(controller.getControlProps().attributes).toMatchObject({
      tabindex: -1,
      "aria-disabled": true,
      "data-disabled": "",
    });
    disabled = false;
    controller.toggle();
    expect(controller.isChecked()).toBe(true);
    expect(onCheckedChange).toHaveBeenCalledExactlyOnceWith(true);
  });
});

describe("choice: who holds the checked state", () => {
  it("shows the owner's value and only asks, when the owner holds it", () => {
    let held: boolean | undefined = false;
    const onCheckedChange = vi.fn();
    const controller = createCheckboxController({
      id: "c",
      control: "input",
      checked: () => held,
      onCheckedChange,
    });
    const before = controller.getState();

    controller.getInputProps().listeners?.change?.(changed(true));
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    expect(controller.isChecked()).toBe(false);
    expect(controller.getInputProps().attributes).toMatchObject({ checked: false });
    expect(controller.getState()).toBe(before);

    held = true;
    expect(controller.getInputProps().attributes).toMatchObject({
      checked: true,
      "data-state": "checked",
    });

    // The owner lets go: the controller's own state shows again.
    held = undefined;
    expect(controller.isChecked()).toBe(false);
  });

  it("holds it itself otherwise, and takes what the native input reports", () => {
    const onCheckedChange = vi.fn();
    const controller = createSwitchController({ id: "s", control: "input", onCheckedChange });
    controller.getInputProps().listeners?.change?.(changed(true));
    expect(controller.getState().checked).toBe(true);
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    // A change event that reports no checked state is not the controller's to read.
    controller.getInputProps().listeners?.change?.({ currentTarget: {} });
    expect(onCheckedChange).toHaveBeenCalledOnce();
  });
});

describe("choice: the mixed state", () => {
  it("is left for 'checked' by a toggle, and states itself as mixed until then", () => {
    const onCheckedChange = vi.fn();
    const controller = createCheckboxController({
      id: "c",
      defaultChecked: true,
      defaultIndeterminate: true,
      onCheckedChange,
    });
    expect(controller.getControlProps().attributes).toMatchObject({
      "aria-checked": "mixed",
      "data-state": "indeterminate",
    });
    controller.toggle();
    expect(controller.getState()).toEqual({ checked: true, indeterminate: false });
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    controller.toggle();
    expect(controller.getState()).toEqual({ checked: false, indeterminate: false });
  });

  it("stays the owner's to clear when the owner holds it", () => {
    let mixed = true;
    const onCheckedChange = vi.fn();
    const controller = createCheckboxController({
      id: "c",
      control: "input",
      indeterminate: () => mixed,
      onCheckedChange,
    });
    expect(controller.getInputProps().attributes).toMatchObject({ "aria-checked": "mixed" });

    controller.getInputProps().listeners?.change?.(changed(true));
    expect(onCheckedChange).toHaveBeenLastCalledWith(true);
    expect(controller.isIndeterminate()).toBe(true);

    mixed = false;
    expect(controller.getInputProps().attributes).not.toHaveProperty("aria-checked");
    expect(controller.getInputProps().attributes).toMatchObject({ "data-state": "checked" });
  });

  it("does not exist for a switch", () => {
    const controller = createSwitchController({
      id: "s",
      control: "input",
      defaultIndeterminate: true,
      indeterminate: () => true,
    });
    expect(controller.isIndeterminate()).toBe(false);
    expect(controller.getInputProps().attributes).not.toHaveProperty("aria-checked");
    expect(controller.getControlProps().attributes).toMatchObject({ "aria-checked": false });
  });
});

describe("choice: a native input", () => {
  it("carries the ID the label points at; the root carries none", () => {
    let id = "terms";
    const controller = createCheckboxController({ id: () => id, control: "input" });
    expect(controller.getRootProps().attributes).not.toHaveProperty("id");
    expect(controller.getInputProps().attributes).toMatchObject({
      "data-wui-component": "checkbox",
      "data-part": "control",
      id: "terms",
      type: "checkbox",
    });
    expect(controller.getLabelProps().attributes).toMatchObject({ for: "terms" });

    id = "renamed";
    expect(controller.getInputProps().attributes?.id).toBe("renamed");
    expect(controller.getLabelProps().attributes?.for).toBe("renamed");
  });

  it("writes no checked-state ARIA a native checkbox states itself; a switch takes its role", () => {
    const checkbox = createCheckboxController({ id: "c", control: "input" }).getInputProps();
    expect(checkbox.attributes).not.toHaveProperty("role");
    expect(checkbox.attributes).not.toHaveProperty("aria-checked");
    const toggle = createSwitchController({ id: "s", control: "input" }).getInputProps();
    expect(toggle.attributes).toMatchObject({ role: "switch", type: "checkbox", checked: false });
    expect(toggle.attributes).not.toHaveProperty("aria-checked");
  });

  it("marks itself invalid only while it is, so an owner's own marking is not cleared", () => {
    let invalid = false;
    const controller = createCheckboxController({
      id: "c",
      control: "input",
      invalid: () => invalid,
    });
    expect(controller.getInputProps().attributes).not.toHaveProperty("aria-invalid");
    expect(controller.getInputProps().attributes).not.toHaveProperty("data-invalid");
    invalid = true;
    expect(controller.getInputProps().attributes).toMatchObject({
      "aria-invalid": true,
      "data-invalid": "",
    });
  });

  it("is described by its own description and error, between what the owner adds", () => {
    const controller = createCheckboxController({ id: "c", control: "input" });
    expect(controller.getInputProps().attributes).not.toHaveProperty("aria-describedby");
    expect(controller.getDescriptionProps().attributes).toMatchObject({
      "data-part": "description",
      id: "c-desc",
    });
    expect(controller.getErrorProps().attributes).toMatchObject({
      "data-part": "error",
      id: "c-error",
      role: "alert",
    });
    const described = controller.getInputProps({
      description: true,
      error: true,
      describedBy: { before: "mine", after: "field-desc  field-error" },
    });
    expect(described.attributes?.["aria-describedby"]).toBe(
      "mine c-desc c-error field-desc field-error",
    );
  });

  it("names each describing element once", () => {
    const controller = createCheckboxController({ id: "c", control: "input" });
    const described = controller.getInputProps({
      description: true,
      describedBy: { before: "field-desc c-desc", after: "field-desc" },
    });
    expect(described.attributes?.["aria-describedby"]).toBe("field-desc c-desc");
  });
});
