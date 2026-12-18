import { describe, expect, it, vi } from "vitest";
import { createRadioGroupController, type PartElement, partSelector } from "../index";

/**
 * A page of one radio group, as far as the controller reads it: the root and the radios inside,
 * each a native input carrying its value. `disabled` radios are the ones the page's
 * `:not([disabled])` leaves out.
 */
function page(values: readonly string[], options: { disabled?: string[]; nested?: number } = {}) {
  const asked: string[] = [];
  const root: PartElement = {
    focus: vi.fn(),
    closest: () => root,
    querySelectorAll: (selector) => {
      asked.push(selector);
      const enabled = radios.filter((radio) => !options.disabled?.includes(radio.value));
      return [...enabled, ...foreign];
    },
  };
  const radio = (value: string, owner: unknown) => ({
    value,
    focus: vi.fn(),
    closest: () => owner,
    querySelectorAll: () => [],
  });
  const radios = values.map((value) => radio(value, root));
  const foreign = Array.from({ length: options.nested ?? 0 }, () => radio("nested", {}));
  const byValue = (value: string) => radios.find((entry) => entry.value === value);
  return { root, radios, foreign, asked, byValue };
}

function pressOn(
  controller: ReturnType<typeof createRadioGroupController>,
  root: PartElement,
  key: string,
  target: unknown,
) {
  const event = { key, target, currentTarget: root, preventDefault: vi.fn() };
  controller.getRootProps().listeners?.keydown?.(event);
  return event;
}

describe("radio group: keyboard", () => {
  it("runs the horizontal arrows the other way right to left", () => {
    const { root, byValue } = page(["a", "b", "c"]);
    const direction = vi.fn(() => "rtl" as const);
    const controller = createRadioGroupController({ id: "g", defaultValue: "a", direction });
    pressOn(controller, root, "ArrowLeft", byValue("a"));
    expect(controller.getState().value).toBe("b");
    expect(direction).toHaveBeenCalledWith(root);
    pressOn(controller, root, "ArrowRight", byValue("b"));
    expect(controller.getState().value).toBe("a");
    pressOn(controller, root, "ArrowDown", byValue("a"));
    expect(controller.getState().value).toBe("b");
  });

  it("walks the radios with the arrows of both axes, Home and End, and chooses each it reaches", () => {
    const { root, byValue } = page(["a", "b", "c"]);
    const onValueChange = vi.fn();
    const controller = createRadioGroupController({ id: "g", defaultValue: "a", onValueChange });
    const press = (key: string, from: string) => pressOn(controller, root, key, byValue(from));

    expect(press("ArrowDown", "a").preventDefault).toHaveBeenCalled();
    expect(byValue("b")?.focus).toHaveBeenCalledTimes(1);
    expect(controller.getState().value).toBe("b");

    press("ArrowRight", "b");
    expect(controller.getState().value).toBe("c");
    press("ArrowDown", "c");
    expect(controller.getState().value).toBe("a");
    press("ArrowLeft", "a");
    expect(controller.getState().value).toBe("c");
    press("ArrowUp", "c");
    expect(controller.getState().value).toBe("b");
    press("Home", "b");
    expect(controller.getState().value).toBe("a");
    press("End", "a");
    expect(controller.getState().value).toBe("c");
    expect(byValue("c")?.focus).toHaveBeenCalledTimes(3);
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual([
      "b",
      "c",
      "a",
      "c",
      "b",
      "a",
      "c",
    ]);
  });

  it("asks only for radios that can take focus, and skips a nested group's", () => {
    const { root, byValue, foreign, asked } = page(["a", "b", "c"], {
      disabled: ["b"],
      nested: 1,
    });
    const controller = createRadioGroupController({ id: "g", defaultValue: "a" });
    pressOn(controller, root, "ArrowDown", byValue("a"));
    expect(asked).toEqual([`${partSelector("radio-group", "item")}:not([disabled])`]);
    expect(byValue("b")?.focus).not.toHaveBeenCalled();
    expect(byValue("c")?.focus).toHaveBeenCalledTimes(1);
    expect(controller.getState().value).toBe("c");
    pressOn(controller, root, "ArrowDown", byValue("c"));
    expect(foreign[0]?.focus).not.toHaveBeenCalled();
    expect(controller.getState().value).toBe("a");
  });

  it("leaves a key alone off a radio, a key it has no use for, and one that would not move", () => {
    const { root, byValue } = page(["a"]);
    const controller = createRadioGroupController({ id: "g" });
    expect(
      pressOn(controller, root, "ArrowDown", { elsewhere: true }).preventDefault,
    ).not.toHaveBeenCalled();
    expect(pressOn(controller, root, "Enter", byValue("a")).preventDefault).not.toHaveBeenCalled();
    expect(
      pressOn(controller, root, "ArrowDown", byValue("a")).preventDefault,
    ).not.toHaveBeenCalled();
    expect(controller.getState().value).toBe("");
  });
});

describe("radio group: who holds the value", () => {
  it("holds it itself by default, and reports each new choice once", () => {
    const onValueChange = vi.fn();
    const controller = createRadioGroupController({ id: "g", onValueChange });
    controller.getItemProps("a").listeners?.change?.({});
    expect(controller.isSelected("a")).toBe(true);
    expect(controller.getItemProps("a").attributes).toMatchObject({
      checked: true,
      "data-state": "checked",
    });
    controller.select("a");
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("a");
  });

  it("shows the owner's value and only asks, when the owner holds it", () => {
    let held = "a";
    const onValueChange = vi.fn();
    const { root, byValue } = page(["a", "b"]);
    const controller = createRadioGroupController({ id: "g", value: () => held, onValueChange });
    const before = controller.getState();

    controller.getItemProps("b").listeners?.change?.({});
    expect(onValueChange).toHaveBeenLastCalledWith("b");
    expect(controller.isSelected("b")).toBe(false);
    pressOn(controller, root, "ArrowDown", byValue("a"));
    expect(byValue("b")?.focus).toHaveBeenCalled();
    expect(onValueChange).toHaveBeenCalledTimes(2);
    expect(controller.getItemProps("a").attributes).toMatchObject({ checked: true });
    expect(controller.getState()).toBe(before);

    held = "b";
    expect(controller.getItemProps("b").attributes).toMatchObject({ checked: true });
  });
});

describe("radio group: items", () => {
  it("are radios sharing one name, with IDs derived from the group's unless they bring one", () => {
    let name: string | undefined;
    const controller = createRadioGroupController({ id: "g", name: () => name });
    expect(controller.getItemProps("standard plan").attributes).toMatchObject({
      "data-wui-component": "radio-group",
      "data-part": "item",
      id: "g-item-standard%20plan",
      type: "radio",
      name: "g",
      value: "standard plan",
      checked: false,
    });
    name = "plan";
    expect(controller.getItemProps("a").attributes?.name).toBe("plan");
    expect(controller.getItemProps("a", { id: "mine" }).attributes?.id).toBe("mine");
    expect(controller.getItemProps("a", { id: "" }).attributes?.id).toBe("g-item-a");
    expect(controller.getLabelProps("a").attributes).toMatchObject({ for: "g-item-a" });
    expect(controller.getLabelProps("a", { id: "mine" }).attributes?.for).toBe("mine");
  });

  it("are described by their description, after whatever the owner names", () => {
    const controller = createRadioGroupController({ id: "g" });
    expect(controller.getItemProps("a").attributes).not.toHaveProperty("aria-describedby");
    expect(controller.getDescriptionProps("a").attributes).toMatchObject({
      "data-part": "description",
      id: "g-item-a-desc",
    });
    expect(
      controller.getItemProps("a", { description: true, describedBy: "hint" }).attributes?.[
        "aria-describedby"
      ],
    ).toBe("hint g-item-a-desc");
    expect(
      controller.getItemProps("a", { describedBy: "hint" }).attributes?.["aria-describedby"],
    ).toBe("hint");
  });

  it("follow the group's disabled state unless they set their own", () => {
    let disabled = true;
    const onValueChange = vi.fn();
    const controller = createRadioGroupController({
      id: "g",
      disabled: () => disabled,
      onValueChange,
    });
    expect(controller.getRootProps().attributes).toMatchObject({ "data-disabled": "" });
    expect(controller.getItemProps("a").attributes).toMatchObject({
      disabled: true,
      "data-disabled": "",
    });
    expect(controller.getItemProps("b", { disabled: false }).attributes?.disabled).toBe(false);
    controller.getItemProps("a").listeners?.change?.({});
    expect(onValueChange).not.toHaveBeenCalled();
    disabled = false;
    expect(controller.getItemProps("a").attributes?.disabled).toBe(false);
    expect(controller.getItemProps("c", { disabled: true }).attributes?.disabled).toBe(true);
  });

  it("mark the group required and invalid on the radiogroup, only while they are set", () => {
    let marked = false;
    const controller = createRadioGroupController({
      id: "g",
      required: () => marked,
      invalid: () => marked,
    });
    for (const absent of ["aria-invalid", "aria-required", "data-invalid"])
      expect(controller.getItemProps("a").attributes).not.toHaveProperty(absent);
    for (const absent of ["aria-invalid", "aria-required"])
      expect(controller.getRootProps().attributes).not.toHaveProperty(absent);
    marked = true;
    expect(controller.getRootProps().attributes).toMatchObject({
      role: "radiogroup",
      "aria-invalid": true,
      "aria-required": true,
    });
    // ARIA defines both on the radiogroup, not on a radio: a radio keeps only its styling hook.
    const radio = controller.getItemProps("a").attributes;
    expect(radio).toMatchObject({ "data-invalid": "" });
    expect(radio).not.toHaveProperty("aria-invalid");
    expect(radio).not.toHaveProperty("aria-required");
  });
});

describe("radio group: the root", () => {
  it("is a radiogroup laid out horizontally unless told otherwise", () => {
    expect(createRadioGroupController({ id: "g" }).getRootProps().attributes).toMatchObject({
      "data-wui-component": "radio-group",
      "data-part": "root",
      "data-orientation": "horizontal",
      id: "g",
      role: "radiogroup",
    });
    let orientation: "horizontal" | "vertical" = "horizontal";
    const controller = createRadioGroupController({ id: "g", orientation: () => orientation });
    orientation = "vertical";
    expect(controller.getRootProps().attributes).toMatchObject({ "data-orientation": "vertical" });
  });
});
