import { describe, expect, it, vi } from "vitest";
import { createToggleGroupController, type PartElement, partSelector } from "../index";

/**
 * A page of one toggle group, as far as the controller reads it: the root and the items inside.
 * `disabled` items are the ones the page's `:not([disabled])` leaves out.
 */
function page(count: number, options: { disabled?: number[]; nested?: number } = {}) {
  const asked: string[] = [];
  const root: PartElement = {
    focus: vi.fn(),
    closest: () => root,
    querySelectorAll: (selector) => {
      asked.push(selector);
      return [...items.filter((_, index) => !options.disabled?.includes(index)), ...foreign];
    },
  };
  const item = (owner: unknown) => ({
    focus: vi.fn(),
    closest: () => owner,
    querySelectorAll: () => [],
  });
  const items = Array.from({ length: count }, () => item(root));
  const foreign = Array.from({ length: options.nested ?? 0 }, () => item({}));
  return { root, items, foreign, asked };
}

function pressOn(
  controller: ReturnType<typeof createToggleGroupController>,
  root: PartElement,
  key: string,
  target: unknown,
) {
  const event = { key, target, currentTarget: root, preventDefault: vi.fn() };
  controller.getRootProps().listeners?.keydown?.(event);
  return event;
}

describe("toggle group: pressing", () => {
  it("presses one item at a time in single mode, and lets the pressed one go", () => {
    const onValueChange = vi.fn();
    const controller = createToggleGroupController({ id: "t", onValueChange });
    controller.toggle("a");
    controller.toggle("b");
    expect(controller.getState().value).toEqual(["b"]);
    controller.toggle("b");
    expect(controller.getState().value).toEqual([]);
    // Single mode reports one value, "" for none.
    expect(onValueChange.mock.calls.map(([value]) => value)).toEqual(["a", "b", ""]);
    expect(controller.getValue()).toBe("");
  });

  it("takes either shape of value in either mode, and gives the shape of its mode", () => {
    const single = createToggleGroupController({ id: "t", defaultValue: "b" });
    expect(single.getValue()).toBe("b");
    expect(single.getPressed()).toEqual(["b"]);
    const multiple = createToggleGroupController({ id: "u", type: "multiple", value: () => "a" });
    expect(multiple.getValue()).toEqual(["a"]);
    expect(multiple.isPressed("a")).toBe(true);
    multiple.syncValue("");
    expect(multiple.getState().value).toEqual([]);
  });

  it("presses items independently in multiple mode, in the order they are pressed", () => {
    const controller = createToggleGroupController({
      id: "t",
      type: "multiple",
      defaultValue: ["b"],
    });
    controller.toggle("a");
    expect(controller.getState().value).toEqual(["b", "a"]);
    controller.toggle("b");
    expect(controller.getState().value).toEqual(["a"]);
  });

  it("reads the type when it toggles, so the owner can change it", () => {
    let type: "single" | "multiple" = "multiple";
    const controller = createToggleGroupController({ id: "t", type: () => type });
    controller.toggle("a");
    controller.toggle("b");
    type = "single";
    controller.toggle("c");
    expect(controller.getState().value).toEqual(["c"]);
  });

  it("shows the owner's value and only asks, when the owner holds it", () => {
    let held: readonly string[] = ["a"];
    const onValueChange = vi.fn();
    const controller = createToggleGroupController({
      id: "t",
      type: "multiple",
      value: () => held,
      onValueChange,
    });
    const before = controller.getState();
    controller.getItemProps("b").listeners?.click?.({});
    expect(onValueChange).toHaveBeenLastCalledWith(["a", "b"]);
    expect(controller.isPressed("b")).toBe(false);
    expect(controller.getState()).toBe(before);
    held = ["a", "b"];
    expect(controller.getItemProps("b").attributes).toMatchObject({ "aria-pressed": true });
  });

  it("does nothing while the group or the item is disabled", () => {
    let disabled = true;
    const onValueChange = vi.fn();
    const controller = createToggleGroupController({
      id: "t",
      disabled: () => disabled,
      onValueChange,
    });
    controller.toggle("a");
    controller.getItemProps("a").listeners?.click?.({});
    disabled = false;
    controller.getItemProps("a", true).listeners?.click?.({});
    expect(onValueChange).not.toHaveBeenCalled();
    controller.getItemProps("a").listeners?.click?.({});
    expect(onValueChange).toHaveBeenCalledExactlyOnceWith("a");
  });
});

describe("toggle group: items", () => {
  it("are buttons stating whether they are pressed", () => {
    const controller = createToggleGroupController({ id: "t", defaultValue: ["a"] });
    expect(controller.getItemProps("a").attributes).toMatchObject({
      "data-wui-component": "toggle-group",
      "data-part": "item",
      "data-state": "on",
      "data-active": "",
      type: "button",
      disabled: false,
      "aria-pressed": true,
    });
    expect(controller.getItemProps("b", true).attributes).toMatchObject({
      "data-state": "off",
      "data-disabled": "",
      disabled: true,
      "aria-pressed": false,
    });
    expect(controller.getItemProps("b").attributes).not.toHaveProperty("data-active");
  });

  it("put one stop in the Tab order: the first pressed, else the first item", () => {
    let first: string | undefined = "a";
    const controller = createToggleGroupController({
      id: "t",
      type: "multiple",
      firstItem: () => first,
    });
    const tabindex = (value: string) => controller.getItemProps(value).attributes?.tabindex;
    expect([tabindex("a"), tabindex("b"), tabindex("c")]).toEqual([0, -1, -1]);
    controller.toggle("c");
    controller.toggle("b");
    expect([tabindex("a"), tabindex("b"), tabindex("c")]).toEqual([-1, -1, 0]);
    controller.toggle("c");
    controller.toggle("b");
    first = "b";
    expect([tabindex("a"), tabindex("b")]).toEqual([-1, 0]);
  });
});

describe("toggle group: the root", () => {
  it("is a named group, laid out horizontally unless told otherwise", () => {
    expect(
      createToggleGroupController({ id: "t", label: "Align" }).getRootProps().attributes,
    ).toMatchObject({
      "data-wui-component": "toggle-group",
      "data-part": "root",
      "data-orientation": "horizontal",
      id: "t",
      role: "group",
      "aria-label": "Align",
    });
    const disabled = createToggleGroupController({
      id: "t",
      orientation: "vertical",
      disabled: true,
    });
    expect(disabled.getRootProps().attributes).toMatchObject({
      "data-orientation": "vertical",
      "data-disabled": "",
    });
  });
});

describe("toggle group: keyboard", () => {
  it("walks the items with the arrows of its orientation, Home and End, and wraps", () => {
    const { root, items } = page(3);
    const [first, second, third] = items;
    const controller = createToggleGroupController({ id: "t" });

    expect(pressOn(controller, root, "ArrowRight", first).preventDefault).toHaveBeenCalled();
    expect(second?.focus).toHaveBeenCalledTimes(1);
    pressOn(controller, root, "ArrowLeft", first);
    expect(third?.focus).toHaveBeenCalledTimes(1);
    pressOn(controller, root, "Home", third);
    expect(first?.focus).toHaveBeenCalledTimes(1);
    pressOn(controller, root, "End", first);
    expect(third?.focus).toHaveBeenCalledTimes(2);
    expect(pressOn(controller, root, "ArrowDown", first).preventDefault).not.toHaveBeenCalled();
    // Focus moves alone.
    expect(controller.getState().value).toEqual([]);
  });

  it("runs the horizontal arrows the other way right to left", () => {
    const { root, items } = page(3);
    const controller = createToggleGroupController({ id: "t", direction: () => "rtl" });
    pressOn(controller, root, "ArrowLeft", items[0]);
    expect(items[1]?.focus).toHaveBeenCalledTimes(1);
    pressOn(controller, root, "ArrowRight", items[0]);
    expect(items[2]?.focus).toHaveBeenCalledTimes(1);
  });

  it("takes the vertical arrows when it is laid out vertically", () => {
    const { root, items } = page(2);
    const controller = createToggleGroupController({ id: "t", orientation: () => "vertical" });
    pressOn(controller, root, "ArrowDown", items[0]);
    expect(items[1]?.focus).toHaveBeenCalledTimes(1);
    pressOn(controller, root, "ArrowUp", items[1]);
    expect(items[0]?.focus).toHaveBeenCalledTimes(1);
    expect(pressOn(controller, root, "ArrowRight", items[0]).preventDefault).not.toHaveBeenCalled();
  });

  it("asks only for items that can take focus, and skips a nested group's", () => {
    const { root, items, foreign, asked } = page(3, { disabled: [1], nested: 1 });
    const controller = createToggleGroupController({ id: "t" });
    pressOn(controller, root, "ArrowRight", items[0]);
    expect(asked).toEqual([`${partSelector("toggle-group", "item")}:not([disabled])`]);
    expect(items[1]?.focus).not.toHaveBeenCalled();
    expect(items[2]?.focus).toHaveBeenCalledTimes(1);
    pressOn(controller, root, "ArrowRight", items[2]);
    expect(foreign[0]?.focus).not.toHaveBeenCalled();
    expect(items[0]?.focus).toHaveBeenCalledTimes(1);
  });
});

describe("toggle-group: an owner's value read again", () => {
  it("gives the same list while the owner's value says the same", () => {
    let value: string | readonly string[] = ["a", "b"];
    const group = createToggleGroupController({
      id: "t",
      type: "multiple",
      value: () => [...value],
    });
    const first = group.getPressed();
    expect(group.getPressed()).toBe(first);
    expect(group.getValue()).toBe(first);
    value = ["a"];
    expect(group.getPressed()).toEqual(["a"]);
    expect(group.getPressed()).not.toBe(first);
  });
});
