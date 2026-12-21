import { describe, expect, it, vi } from "vitest";
import { type CollectionItem, createSelectController, stepListboxHighlight } from "../index";

const fruits: readonly CollectionItem[] = [
  { value: "apple", label: "Apple" },
  { value: "banana", label: "Banana", disabled: true },
  { value: "cherry", label: "Cherry" },
];
const key = (name: string) => ({ key: name, preventDefault: vi.fn() });

/** A select over the fruits, its keys pressed on the trigger. */
function select(options: Partial<Parameters<typeof createSelectController>[0]> = {}) {
  const controller = createSelectController({ id: "s", ...options });
  controller.setItems(fruits);
  const press = (name: string) => {
    const event = key(name);
    controller.getTriggerProps().listeners?.keydown?.(event);
    return event;
  };
  return { controller, press };
}

describe("select: where a step takes the highlight", () => {
  it("goes from nowhere to the first item, or to the last going back", () => {
    expect(stepListboxHighlight(fruits, -1, 1)).toBe(0);
    expect(stepListboxHighlight(fruits, -1, -1)).toBe(2);
  });

  it("passes over a disabled item", () => {
    expect(stepListboxHighlight(fruits, 0, 1)).toBe(2);
    expect(stepListboxHighlight(fruits, 2, -1)).toBe(0);
  });

  it("wraps around at an end, or stays where it is when it must not", () => {
    expect(stepListboxHighlight(fruits, 2, 1)).toBe(0);
    expect(stepListboxHighlight(fruits, 0, -1)).toBe(2);
    expect(stepListboxHighlight(fruits, 2, 1, false)).toBe(2);
    expect(stepListboxHighlight(fruits, 0, -1, false)).toBe(0);
  });

  it("finds nothing where nothing can be highlighted", () => {
    expect(stepListboxHighlight([], -1, 1)).toBe(-1);
    expect(stepListboxHighlight([{ value: "x", label: "X", disabled: true }], -1, 1)).toBe(-1);
  });
});

describe("select: keyboard", () => {
  it("opens on an arrow key and highlights the first item, or the last going up", () => {
    const down = select();
    expect(down.press("ArrowDown").preventDefault).toHaveBeenCalled();
    expect(down.controller.getState()).toMatchObject({ open: true, highlightedIndex: 0 });

    const up = select();
    up.press("ArrowUp");
    expect(up.controller.getState()).toMatchObject({ open: true, highlightedIndex: 2 });
  });

  it("walks the open list, wrapping around unless told not to", () => {
    const { controller, press } = select();
    press("ArrowDown");
    press("ArrowDown");
    expect(controller.getState().highlightedIndex).toBe(2);
    press("ArrowDown");
    expect(controller.getState().highlightedIndex).toBe(0);

    const stopping = select({ loop: () => false });
    stopping.press("ArrowUp");
    stopping.press("ArrowDown");
    expect(stopping.controller.getState().highlightedIndex).toBe(2);
  });

  it("jumps to the ends of an open list with Home and End", () => {
    const { controller, press } = select();
    expect(press("End").preventDefault).not.toHaveBeenCalled();
    press("ArrowDown");
    press("End");
    expect(controller.getState().highlightedIndex).toBe(2);
    press("Home");
    expect(controller.getState().highlightedIndex).toBe(0);
  });

  it("chooses the highlighted item with Enter or Space, and closes", () => {
    const onValueChange = vi.fn();
    const onOpenChange = vi.fn();
    const { controller, press } = select({ onValueChange, onOpenChange });
    press("ArrowUp");
    expect(press(" ").preventDefault).toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({ value: "cherry", open: false });
    expect(onValueChange).toHaveBeenCalledWith("cherry");
    expect(onOpenChange).toHaveBeenLastCalledWith(false);

    press("ArrowDown");
    press("Enter");
    expect(controller.getState().value).toBe("apple");
  });

  it("jumps to an item by the first letter of its label", () => {
    const { controller, press } = select();
    press("ArrowDown");
    press("c");
    expect(controller.getState().highlightedIndex).toBe(2);
  });

  it("closes on Escape, and leaves an Escape on a closed list to the page", () => {
    const { controller, press } = select();
    expect(press("Escape").preventDefault).not.toHaveBeenCalled();
    press("ArrowDown");
    expect(press("Escape").preventDefault).toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({ open: false, highlightedIndex: -1 });
  });
});

describe("select: who holds the state", () => {
  it("shows the owner's value and only asks, when the owner holds it", () => {
    let held: string | undefined = "apple";
    const onValueChange = vi.fn();
    const { controller } = select({ value: () => held, onValueChange });
    const before = controller.getState().value;

    controller.select("cherry");
    expect(onValueChange).toHaveBeenCalledWith("cherry");
    expect(controller.getState().value).toBe(before);
    expect(controller.getItemProps(0).attributes).toMatchObject({ "aria-selected": true });
    expect(controller.getSelectedItem()?.label).toBe("Apple");

    held = "cherry";
    expect(controller.getItemProps(2).attributes).toMatchObject({ "aria-selected": true });
    expect(controller.getHiddenInputProps("fruit").attributes?.value).toBe("cherry");
  });

  it("does not report a choice of the value it already has", () => {
    const onValueChange = vi.fn();
    const { controller } = select({ defaultValue: "apple", onValueChange });
    controller.select("apple");
    expect(onValueChange).not.toHaveBeenCalled();
  });

  it("asks to open and close when the owner holds the open state", () => {
    let open: boolean | undefined = false;
    const onOpenChange = vi.fn();
    const { controller, press } = select({ open: () => open, onOpenChange });

    press("ArrowDown");
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect(controller.isOpen()).toBe(false);
    // Nothing is highlighted in a list its owner keeps closed.
    expect(controller.getItemProps(0).attributes).not.toHaveProperty("data-highlighted");

    open = true;
    expect(controller.getItemProps(0).attributes).toMatchObject({ "data-highlighted": "" });
    controller.close();
    expect(onOpenChange).toHaveBeenLastCalledWith(false);
    expect(controller.isOpen()).toBe(true);
  });

  it("closes on a press outside, unless the owner keeps it open", () => {
    const { controller } = select();
    controller.open();
    const keep = vi.fn((event: { preventDefault?: () => void }) => event.preventDefault?.());
    const event = { defaultPrevented: false, preventDefault: vi.fn() };
    event.preventDefault.mockImplementation(() => {
      event.defaultPrevented = true;
    });
    controller.interactOutside(event, keep);
    expect(controller.isOpen()).toBe(true);
    controller.interactOutside();
    expect(controller.isOpen()).toBe(false);
  });
});

describe("select: items the runtime learns from its rendering", () => {
  it("tells subscribers when they change, and only then", () => {
    const controller = createSelectController({ id: "s" });
    const listener = vi.fn();
    controller.subscribe(listener);
    controller.syncItems(fruits);
    expect(listener).toHaveBeenCalledTimes(1);
    controller.syncItems(fruits.map((item) => ({ ...item })));
    expect(listener).toHaveBeenCalledTimes(1);
    expect(controller.indexOf("cherry")).toBe(2);
  });

  it("keeps the highlighted item highlighted wherever it moves, and drops one that left", () => {
    const controller = createSelectController({ id: "s" });
    controller.syncItems(fruits);
    controller.open();
    controller.highlight(2);
    controller.syncItems([fruits[2] as CollectionItem, fruits[0] as CollectionItem]);
    expect(controller.getState().highlightedIndex).toBe(0);
    controller.syncItems([fruits[0] as CollectionItem]);
    expect(controller.getState().highlightedIndex).toBe(-1);
  });

  it("lets a key that opened the list before it had items highlight one once they come", () => {
    const controller = createSelectController({ id: "s" });
    controller.getTriggerProps().listeners?.keydown?.(key("ArrowUp"));
    expect(controller.getState()).toMatchObject({ open: true, highlightedIndex: -1 });
    controller.syncItems(fruits);
    expect(controller.getState().highlightedIndex).toBe(2);
  });

  it("keeps the items it saw last while the list is away, so the value keeps its label", () => {
    const controller = createSelectController({ id: "s", defaultValue: "cherry" });
    expect(controller.getSelectedItem()).toBeUndefined();
    controller.syncItems(fruits);
    expect(controller.getSelectedItem()?.label).toBe("Cherry");
  });
});

describe("select: parts", () => {
  it("hides the closed list by attribute, and always names it, by default", () => {
    const { controller } = select();
    expect(controller.getContentProps().attributes).toMatchObject({ hidden: true });
    expect(controller.getTriggerProps().attributes?.["aria-controls"]).toBe("s-content");
  });

  it("names the list only while it is there, for a runtime that does not render it closed", () => {
    const { controller } = select({ closedContent: "unmounted" });
    expect(controller.getContentProps().attributes).not.toHaveProperty("hidden");
    expect(controller.getTriggerProps().attributes?.["aria-controls"]).toBeUndefined();
    controller.open();
    expect(controller.getTriggerProps().attributes?.["aria-controls"]).toBe("s-content");
  });

  it("points the trigger and the list at the highlighted item while it is open", () => {
    const { controller, press } = select();
    expect(controller.getTriggerProps().attributes?.["aria-activedescendant"]).toBeUndefined();
    press("ArrowDown");
    const item = controller.getItemProps(0).attributes;
    expect(controller.getTriggerProps().attributes?.["aria-activedescendant"]).toBe(item?.id);
    expect(controller.getContentProps().attributes?.["aria-activedescendant"]).toBe(item?.id);
    expect(controller.getContentProps().attributes?.["aria-labelledby"]).toBe(
      controller.getTriggerProps().attributes?.id,
    );
  });

  it("names the list by what labels its trigger, not by the trigger and its value", () => {
    const { controller } = select();
    const named = controller.getContentProps({ label: "Fruit" }).attributes;
    expect(named?.["aria-label"]).toBe("Fruit");
    expect(named?.["aria-labelledby"]).toBeUndefined();
    const labelled = controller.getContentProps({ labelledBy: "fruit-label", label: "Fruit" });
    expect(labelled.attributes?.["aria-labelledby"]).toBe("fruit-label");
    expect(labelled.attributes?.["aria-label"]).toBeUndefined();
  });

  it("marks a disabled item, which neither highlights nor chooses", () => {
    const { controller } = select();
    controller.open();
    const banana = controller.getItemProps(1);
    expect(banana.attributes).toMatchObject({ "aria-disabled": true, "data-disabled": "" });
    banana.listeners?.pointermove?.({});
    banana.listeners?.click?.({});
    expect(controller.getState()).toMatchObject({ highlightedIndex: -1, value: "", open: true });
  });

  it("toggles on a press of the trigger", () => {
    const { controller } = select();
    controller.getTriggerProps().listeners?.click?.({});
    expect(controller.isOpen()).toBe(true);
    controller.toggle();
    expect(controller.isOpen()).toBe(false);
  });
});
