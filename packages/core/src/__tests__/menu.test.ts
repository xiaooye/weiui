import { describe, expect, it, vi } from "vitest";
import {
  createMenuController,
  type MenuOptions,
  type PartElement,
  partSelector,
  type WeiUIEvent,
} from "../index";

const ITEMS = [
  { value: "edit", label: "Edit" },
  { value: "copy", label: "Copy", disabled: true },
  { value: "delete", label: "Delete" },
  { value: "duplicate", label: "Duplicate" },
  { value: "export", label: "Export" },
];

function menu(options: Partial<MenuOptions> = {}, items = ITEMS) {
  const controller = createMenuController({ id: "m", ...options });
  controller.setItems(items);
  return controller;
}

/** A key event as far as the controller reads it, whose `preventDefault` really prevents. */
function key(name: string, extra: Partial<WeiUIEvent> & Record<string, unknown> = {}) {
  const event: WeiUIEvent & { defaultPrevented: boolean } = {
    key: name,
    defaultPrevented: false,
    preventDefault: vi.fn(() => {
      event.defaultPrevented = true;
    }),
    ...extra,
  };
  return event;
}

/**
 * The open content of one menu on a page, as far as the controller reads it: the content, and the
 * items inside it, each showing `shown[i]`; `marks[i]` is the text of an item's indicator. A key is
 * pressed in the content; `at` is when, as the event says.
 */
function page(
  controller: ReturnType<typeof menu>,
  shown: readonly string[],
  marks: readonly string[] = [],
) {
  const asked: string[] = [];
  const content: PartElement = {
    focus: vi.fn(),
    closest: () => content,
    querySelectorAll: (selector) => {
      asked.push(selector);
      return selector === partSelector("menu", "item") ? [...items, nested] : [];
    },
  };
  const element = (text: string, owner: unknown, mark?: string) => ({
    textContent: `${mark ?? ""}${text}`,
    focus: vi.fn(),
    closest: () => owner,
    querySelectorAll: (selector: string) =>
      mark !== undefined && selector.split(", ").includes(partSelector("menu", "itemIndicator"))
        ? [{ textContent: mark }]
        : [],
  });
  const items = shown.map((text, index) => element(text, content, marks[index]));
  const nested = element("Nested", {});
  const type = (text: string, at: number) => {
    for (const character of text) {
      const event = key(character, { currentTarget: content, timeStamp: at });
      controller.getContentProps().listeners?.keydown?.(event);
    }
    return controller.getState().highlightedIndex;
  };
  return { content, asked, type };
}

describe("menu: opening", () => {
  it("toggles on the trigger, and highlights nothing, unless told otherwise", () => {
    const onOpenChange = vi.fn();
    const controller = menu({ onOpenChange });
    const click = () => controller.getTriggerProps().listeners?.click?.({});
    click();
    expect(controller.getState()).toEqual({ open: true, highlightedIndex: -1, step: [] });
    click();
    expect(controller.isOpen()).toBe(false);
    expect(onOpenChange.mock.calls).toEqual([[true], [false]]);
  });

  it("highlights the first item that can be chosen as it opens, when told to", () => {
    const controller = menu({ highlightOnOpen: "first" }, [
      { value: "a", label: "A", disabled: true },
      { value: "b", label: "B" },
    ]);
    controller.open();
    expect(controller.getState().highlightedIndex).toBe(1);
    controller.close();
    expect(controller.getState().highlightedIndex).toBe(-1);
  });

  it("open from the start, highlights the first item that can be chosen once it has its items", () => {
    const open = createMenuController({ id: "m", defaultOpen: true, highlightOnOpen: "first" });
    expect(open.getState().highlightedIndex).toBe(-1);
    open.setItems([
      { value: "a", label: "A", disabled: true },
      { value: "b", label: "B" },
    ]);
    expect(open.getState()).toEqual({ open: true, highlightedIndex: 1, step: [] });
    // Once: items handed over again later (one added) move nothing.
    open.highlight(0);
    open.setItems([
      { value: "a", label: "A" },
      { value: "b", label: "B" },
    ]);
    expect(open.getState().highlightedIndex).toBe(0);
    // Without `highlightOnOpen`, or closed at first, nothing.
    expect(menu({ defaultOpen: true }).getState().highlightedIndex).toBe(-1);
    expect(menu({ highlightOnOpen: "first" }).getState().highlightedIndex).toBe(-1);
  });

  it("only opens from the trigger, when that is its action", () => {
    const controller = menu({ triggerAction: "open" });
    controller.getTriggerProps().listeners?.click?.({});
    controller.getTriggerProps().listeners?.click?.({});
    expect(controller.isOpen()).toBe(true);
  });

  it("opens from the trigger's arrow keys on the first or the last item that can be chosen", () => {
    const down = menu();
    const pressed = key("ArrowDown");
    down.getTriggerProps().listeners?.keydown?.(pressed);
    expect(pressed.preventDefault).toHaveBeenCalled();
    expect(down.getState()).toEqual({ open: true, highlightedIndex: 0, step: [] });

    const up = menu({ highlightOnOpen: "first" });
    up.getTriggerProps().listeners?.keydown?.(key("ArrowUp"));
    expect(up.getState()).toEqual({ open: true, highlightedIndex: 4, step: [] });
    // Once open, the trigger's arrows walk the items.
    up.getTriggerProps().listeners?.keydown?.(key("ArrowDown"));
    expect(up.getState().highlightedIndex).toBe(0);

    const other = key("Enter");
    menu().getTriggerProps().listeners?.keydown?.(other);
    expect(other.preventDefault).not.toHaveBeenCalled();
  });
});

describe("menu: keyboard in the content", () => {
  const press = (controller: ReturnType<typeof menu>, name: string) => {
    const event = key(name);
    controller.getContentProps().listeners?.keydown?.(event);
    expect(event.preventDefault).toHaveBeenCalled();
    return controller.getState().highlightedIndex;
  };

  it("walks the items that can be chosen with the arrow keys, Home and End, wrapping around", () => {
    const controller = menu({ highlightOnOpen: "first" });
    controller.open();
    expect(press(controller, "ArrowDown")).toBe(2);
    expect(press(controller, "End")).toBe(4);
    expect(press(controller, "ArrowDown")).toBe(0);
    expect(press(controller, "ArrowUp")).toBe(4);
    expect(press(controller, "Home")).toBe(0);
  });

  it("starts from the end when going up with nothing highlighted", () => {
    const controller = menu();
    controller.open();
    expect(press(controller, "ArrowUp")).toBe(4);
  });

  it("stops at the ends when `loop` is off, and wraps by default", () => {
    const controller = menu({ loop: false, highlightOnOpen: "first" });
    controller.open();
    expect(press(controller, "End")).toBe(4);
    expect(press(controller, "ArrowDown")).toBe(4);
    expect(press(controller, "Home")).toBe(0);
    expect(press(controller, "ArrowUp")).toBe(0);
    const wrapping = menu({ loop: true, highlightOnOpen: "first" });
    wrapping.open();
    expect(press(wrapping, "ArrowUp")).toBe(4);
  });

  it("closes on Tab without preventing it, so that focus moves on", () => {
    const controller = menu({ highlightOnOpen: "first" });
    controller.open();
    const event = key("Tab");
    controller.getContentProps().listeners?.keydown?.(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
    expect(controller.getState()).toEqual({ open: false, highlightedIndex: -1, step: [] });
  });

  it("closes on Escape", () => {
    const controller = menu({ highlightOnOpen: "first" });
    controller.open();
    press(controller, "Escape");
    expect(controller.getState()).toEqual({ open: false, highlightedIndex: -1, step: [] });
  });
});

describe("menu: typeahead", () => {
  it("highlights the next item that starts with a letter typed, reading the labels on the page", () => {
    const controller = menu({ highlightOnOpen: "first" });
    controller.open();
    const { type, asked } = page(controller, ["Edit", "Copy", "Delete", "Duplicate", "Export"]);
    expect(type("d", 0)).toBe(2);
    // The same letter once more moves on to the next item that starts with it, typed quickly or not.
    expect(type("d", 100)).toBe(3);
    expect(type("d", 1000)).toBe(2);
    expect(asked).toContain(partSelector("menu", "item"));
  });

  it("passes over an item that cannot be chosen, and leaves the highlight alone without a match", () => {
    const controller = menu({ highlightOnOpen: "first" });
    controller.open();
    const { type } = page(controller, ["Edit", "Copy", "Delete", "Duplicate", "Export"]);
    expect(type("c", 0)).toBe(0);
    expect(type("z", 1000)).toBe(0);
  });

  it("matches a longer search from the item it is on, until a pause ends the search", () => {
    const controller = menu({ highlightOnOpen: "first" });
    controller.open();
    const { type } = page(controller, ["Edit", "Copy", "Delete", "Duplicate", "Export"]);
    expect(type("du", 0)).toBe(3);
    expect(type("p", 400)).toBe(3);
    expect(type("e", 1000)).toBe(4);
  });

  it("takes a space into a search under way, but does not start one with it", () => {
    const labels = ["Open", "New file", "Newfangled", "Find"];
    const controller = menu(
      { highlightOnOpen: "first" },
      labels.map((label) => ({ value: label, label })),
    );
    controller.open();
    const { type } = page(controller, labels);
    expect(type(" n", 0)).toBe(1);
    expect(type("new f", 1000)).toBe(1);
  });

  it("does not read the mark of a checked item as part of its label", () => {
    const controller = menu({ highlightOnOpen: "first" });
    controller.open();
    const { type } = page(controller, ["Edit", "Copy", "Delete", "Duplicate", "Export"], ["✓"]);
    expect(type("d", 0)).toBe(2);
    expect(type("e", 1000)).toBe(4);
    expect(type("e", 2000)).toBe(0);
  });

  it("skips a menu nested in the content", () => {
    const controller = menu({ highlightOnOpen: "first" }, [{ value: "a", label: "A" }]);
    controller.open();
    const { type } = page(controller, ["Alpha"]);
    expect(type("n", 0)).toBe(0);
  });

  it("reads the collection's labels off the page, and leaves shortcuts alone", () => {
    const controller = menu({ highlightOnOpen: "first" });
    controller.open();
    const typed = key("e");
    controller.getContentProps().listeners?.keydown?.(typed);
    expect(typed.preventDefault).toHaveBeenCalled();
    expect(controller.getState().highlightedIndex).toBe(4);

    const shortcut = key("d", { ctrlKey: true });
    controller.getContentProps().listeners?.keydown?.(shortcut);
    expect(shortcut.preventDefault).not.toHaveBeenCalled();
    expect(controller.getState().highlightedIndex).toBe(4);
  });
});

describe("menu: choosing an item", () => {
  it("tells the owner, then closes; an item that cannot be chosen does neither", () => {
    const calls: string[] = [];
    const controller = menu({ onOpenChange: (open) => calls.push(`open ${open}`) });
    controller.open();
    controller.getItemProps(1, { onSelect: () => calls.push("copy") }).listeners?.click?.({});
    expect(controller.isOpen()).toBe(true);
    controller.getItemProps(0, { onSelect: () => calls.push("edit") }).listeners?.click?.({});
    expect(calls).toEqual(["open true", "edit", "open false"]);
  });

  it("reports a checkbox item's new state", () => {
    const onCheckedChange = vi.fn();
    const controller = menu();
    controller.open();
    controller
      .getItemProps(0, { type: "checkbox", checked: true, onCheckedChange })
      .listeners?.click?.({});
    expect(onCheckedChange).toHaveBeenCalledWith(false);
    expect(controller.isOpen()).toBe(false);
  });

  it("chooses with Enter or Space by clicking the item, so its own click handling runs", () => {
    const controller = menu();
    controller.open();
    const element = { click: vi.fn() };
    for (const name of ["Enter", " "]) {
      const pressed = key(name, { currentTarget: element });
      controller.getItemProps(0).listeners?.keydown?.(pressed);
      expect(pressed.preventDefault).toHaveBeenCalled();
    }
    expect(element.click).toHaveBeenCalledTimes(2);

    // Off the page there is nothing to click: the item is chosen directly.
    const onSelect = vi.fn();
    controller.getItemProps(0, { onSelect }).listeners?.keydown?.(key("Enter"));
    expect(onSelect).toHaveBeenCalled();
    expect(controller.isOpen()).toBe(false);
  });

  it("leaves Enter alone on an item that cannot be chosen, and Space in a search under way", () => {
    const controller = menu({ highlightOnOpen: "first" });
    controller.open();
    const element = { click: vi.fn() };
    const blocked = key("Enter", { currentTarget: element });
    controller.getItemProps(1).listeners?.keydown?.(blocked);
    expect(blocked.preventDefault).not.toHaveBeenCalled();

    controller.getContentProps().listeners?.keydown?.(key("n", { timeStamp: 0 }));
    const space = key(" ", { currentTarget: element, timeStamp: 100 });
    controller.getItemProps(0).listeners?.keydown?.(space);
    expect(space.preventDefault).not.toHaveBeenCalled();
    expect(element.click).not.toHaveBeenCalled();
  });

  it("highlights the item under the pointer, unless it cannot be chosen, and only reports a change", () => {
    const controller = menu();
    const listener = vi.fn();
    controller.subscribe(listener);
    controller.getItemProps(2).listeners?.pointermove?.({});
    controller.getItemProps(2).listeners?.pointermove?.({});
    controller.getItemProps(1).listeners?.pointermove?.({});
    expect(controller.getState().highlightedIndex).toBe(2);
    expect(listener).toHaveBeenCalledTimes(1);
  });
});

describe("menu: a press outside", () => {
  it("closes the menu, unless the owner, asked first, prevents it", () => {
    const controller = menu();
    controller.open();
    controller.interactOutside(key(""), (event) => event.preventDefault?.());
    expect(controller.isOpen()).toBe(true);
    controller.interactOutside();
    expect(controller.isOpen()).toBe(false);
    const ask = vi.fn();
    controller.interactOutside(key(""), ask);
    expect(ask).not.toHaveBeenCalled();
  });
});

describe("menu: semantics", () => {
  it("keeps its output for a runtime that sets no new option", () => {
    const controller = menu();
    expect(controller.getTriggerProps().attributes).toEqual({
      "data-wui-component": "menu",
      "data-part": "trigger",
      "data-state": "closed",
      id: "m-trigger",
      type: "button",
      "aria-haspopup": "menu",
      "aria-expanded": false,
      "aria-controls": "m-content",
    });
    expect(controller.getContentProps().attributes).toEqual({
      "data-wui-component": "menu",
      "data-part": "content",
      "data-state": "closed",
      id: "m-content",
      role: "menu",
      "aria-labelledby": "m-trigger",
      hidden: true,
      tabindex: -1,
    });
    expect(controller.getItemProps(1).attributes).toEqual({
      "data-wui-component": "menu",
      "data-part": "item",
      "data-disabled": "",
      id: "m-item-1",
      role: "menuitem",
      tabindex: -1,
      "aria-disabled": true,
    });
  });

  it("names the content only while it is there, when it is not rendered closed", () => {
    const controller = menu({ closedContent: "unmounted" });
    expect(controller.getTriggerProps().attributes?.["aria-controls"]).toBeUndefined();
    expect(controller.getContentProps().attributes).not.toHaveProperty("hidden");
    controller.open();
    expect(controller.getTriggerProps().attributes?.["aria-controls"]).toBe(
      controller.getContentProps().attributes?.id,
    );
    expect(menu({ closedContent: "inert" }).getContentProps().attributes).toMatchObject({
      inert: true,
    });
  });

  it("describes checkbox and radio items, and lets the runtime say an item is out of reach", () => {
    const controller = menu();
    expect(
      controller.getItemProps(0, { type: "checkbox", checked: true }).attributes,
    ).toMatchObject({
      role: "menuitemcheckbox",
      "aria-checked": true,
      "data-checked": "",
      "data-state": "checked",
    });
    expect(controller.getItemProps(0, { type: "radio" }).attributes).toMatchObject({
      role: "menuitemradio",
      "aria-checked": false,
      "data-state": "unchecked",
    });
    expect(controller.getItemProps(0, { disabled: true }).attributes).toMatchObject({
      "aria-disabled": true,
      "data-disabled": "",
    });
    expect(controller.getItemProps(1, { disabled: false }).attributes).not.toHaveProperty(
      "aria-disabled",
      true,
    );
  });

  it("gives the other parts their roles", () => {
    const controller = menu();
    expect(controller.getSeparatorProps().attributes).toMatchObject({
      "data-part": "separator",
      role: "separator",
    });
    expect(controller.getLabelProps("a").attributes).toMatchObject({
      "data-part": "label",
      id: "m-label-a",
    });
    expect(controller.getLabelProps("a").attributes).not.toHaveProperty("role");
    expect(controller.getGroupProps("a").attributes).toMatchObject({
      "data-wui-component": "menu",
      "data-part": "group",
      role: "group",
      "aria-labelledby": "m-label-a",
    });
    expect(controller.getItemIndicatorProps(true).attributes).toMatchObject({
      "data-part": "itemIndicator",
      "data-state": "checked",
      "aria-hidden": true,
    });
  });
});
