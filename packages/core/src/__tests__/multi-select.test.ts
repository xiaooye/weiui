import { describe, expect, it, vi } from "vitest";
import {
  type CollectionItem,
  createMultiSelectController,
  inGroupOrder,
  type MultiSelectOptions,
  type PartElement,
  partSelector,
} from "../index";
import { zhCN } from "../locales/zh-CN";

interface Framework extends CollectionItem {
  group?: string;
}
const frameworks: readonly Framework[] = [
  { value: "react", label: "React", group: "JS" },
  { value: "vue", label: "Vue", group: "JS", disabled: true },
  { value: "svelte", label: "Svelte", group: "Compiler" },
];
const key = (name: string) => ({ key: name, preventDefault: vi.fn() });

/** A multi-select over the frameworks, its keys pressed on the trigger or in the search field. */
function multiSelect(options: Partial<MultiSelectOptions<Framework>> = {}) {
  const onValueChange = vi.fn();
  const controller = createMultiSelectController<Framework>({
    id: "m",
    items: frameworks,
    onValueChange,
    ...options,
  });
  const press = (name: string) => {
    const event = key(name);
    controller.getTriggerProps().listeners?.keydown?.(event);
    return event;
  };
  const type = (name: string) => {
    const event = key(name);
    controller.getInputProps().listeners?.keydown?.(event);
    return event;
  };
  return { controller, onValueChange, press, type };
}

describe("multi-select: choosing", () => {
  it("chooses and unchooses values, keeping the order they were chosen in", () => {
    const { controller, onValueChange } = multiSelect();
    controller.toggleValue("svelte");
    controller.toggleValue("react");
    expect(controller.getValue()).toEqual(["svelte", "react"]);
    controller.toggleValue("svelte");
    expect(onValueChange).toHaveBeenLastCalledWith(["react"]);
  });

  it("does not choose a disabled item, nor one past the most allowed", () => {
    const { controller, onValueChange } = multiSelect({ max: 1 });
    controller.toggleValue("vue");
    expect(onValueChange).not.toHaveBeenCalled();
    controller.toggleValue("react");
    controller.toggleValue("svelte");
    expect(controller.getValue()).toEqual(["react"]);
  });

  it("chooses every item, as many as allowed, or none once every one is chosen", () => {
    const { controller } = multiSelect();
    controller.getSelectAllProps().listeners?.click?.({});
    // "vue" is disabled: out of reach of "all".
    expect(controller.getValue()).toEqual(["react", "svelte"]);
    expect(controller.isAllSelected()).toBe(true);
    expect(controller.getSelectAllProps().attributes).toMatchObject({ "aria-selected": true });
    controller.toggleAll();
    expect(controller.getValue()).toEqual([]);

    const capped = multiSelect({ max: 2 });
    capped.controller.toggleAll();
    expect(capped.controller.getValue()).toEqual(["react", "svelte"]);
    const one = multiSelect({ max: 1 });
    one.controller.toggleAll();
    expect(one.controller.getValue()).toEqual(["react"]);
  });

  it("leaves a disabled item chosen beforehand as it is, whether selecting or deselecting all", () => {
    const { controller } = multiSelect({ defaultValue: ["vue"] });
    controller.toggleAll();
    expect(controller.getValue()).toEqual(["vue", "react", "svelte"]);
    controller.toggleAll();
    expect(controller.getValue()).toEqual(["vue"]);
  });

  it("removes a chosen value from its button, or the last one", () => {
    const { controller } = multiSelect({ defaultValue: ["react", "svelte"] });
    const remove = controller.getValueRemoveProps("react");
    expect(remove.attributes).toMatchObject({ "aria-label": "Remove React", tabindex: -1 });
    remove.listeners?.click?.({});
    expect(controller.getValue()).toEqual(["svelte"]);
    controller.removeLast();
    expect(controller.getValue()).toEqual([]);
  });

  it("shows the owner's values and only asks, when the owner holds them", () => {
    let held: readonly string[] | undefined = ["react"];
    const { controller, onValueChange } = multiSelect({ value: () => held });
    controller.toggleValue("svelte");
    expect(onValueChange).toHaveBeenCalledWith(["react", "svelte"]);
    expect(controller.getValue()).toEqual(["react"]);
    held = ["react", "svelte"];
    expect(controller.isSelected("svelte")).toBe(true);
  });
});

describe("multi-select: the trigger", () => {
  it("moves to the first and the last enabled item on Home and End, while open, from the trigger", () => {
    const { controller, press, type } = multiSelect();
    expect(press("End").preventDefault).not.toHaveBeenCalled();
    press("ArrowDown");
    const end = press("End");
    expect(end.preventDefault).toHaveBeenCalled();
    expect(controller.getState().highlightedIndex).toBe(2);
    press("Home");
    expect(controller.getState().highlightedIndex).toBe(0);
    // In the search field they move the caret.
    expect(type("End").preventDefault).not.toHaveBeenCalled();
    expect(controller.getState().highlightedIndex).toBe(0);
  });

  it("opens and closes on a press, but not on a press of a value's remove button", () => {
    const { controller } = multiSelect();
    const click = controller.getTriggerProps().listeners?.click;
    click?.({});
    expect(controller.isOpen()).toBe(true);

    const removeButton: PartElement = {
      focus: vi.fn(),
      querySelectorAll: () => [],
      closest: (selector) =>
        selector === partSelector("multi-select", "valueRemove") ? removeButton : null,
    };
    click?.({ target: removeButton });
    expect(controller.isOpen()).toBe(true);
  });

  it("opens on an arrow key, then walks the items without wrapping, passing disabled ones", () => {
    const { controller, press } = multiSelect();
    press("ArrowDown");
    expect(controller.getState()).toMatchObject({ open: true, highlightedIndex: 0 });
    press("ArrowDown");
    expect(controller.getState().highlightedIndex).toBe(2);
    press("ArrowDown");
    expect(controller.getState().highlightedIndex).toBe(2);
  });

  it("opens on Enter or Space, then chooses the highlighted item with either", () => {
    const { controller, press } = multiSelect();
    expect(press(" ").preventDefault).toHaveBeenCalled();
    expect(controller.getState()).toMatchObject({ open: true, highlightedIndex: 0 });
    press("Enter");
    press(" ");
    expect(controller.getValue()).toEqual([]);
    press("Enter");
    expect(controller.getValue()).toEqual(["react"]);
  });

  it("closes on Escape, and leaves an Escape on a closed list to the page", () => {
    const { controller, press } = multiSelect();
    expect(press("Escape").preventDefault).not.toHaveBeenCalled();
    controller.open();
    expect(press("Escape").preventDefault).toHaveBeenCalled();
    expect(controller.isOpen()).toBe(false);
  });

  it("answers no press and no key while disabled, and leaves the tab order", () => {
    const { controller, press } = multiSelect({ disabled: true });
    controller.getTriggerProps().listeners?.click?.({});
    press("ArrowDown");
    expect(controller.isOpen()).toBe(false);
    expect(controller.getTriggerProps().attributes).toMatchObject({
      tabindex: -1,
      "aria-disabled": true,
    });
    controller.getValueRemoveProps("react").listeners?.click?.({});
    expect(controller.getValue()).toEqual([]);
  });

  it("names the search field, which points at the list it is not part of", () => {
    const { controller } = multiSelect();
    expect(controller.getInputProps().attributes).toMatchObject({
      "aria-label": "Search",
      "aria-controls": "m-content",
    });
  });

  it("points at the highlighted item, and names the list only while it is there", () => {
    const { controller, press } = multiSelect({ closedContent: "unmounted" });
    expect(controller.getTriggerProps().attributes?.["aria-controls"]).toBeUndefined();
    press("ArrowDown");
    expect(controller.getTriggerProps().attributes).toMatchObject({
      "aria-controls": "m-content",
      "aria-activedescendant": "m-item-0",
    });
    expect(controller.getContentProps().attributes).toMatchObject({
      role: "listbox",
      "aria-multiselectable": true,
    });
  });
});

describe("multi-select: the search field", () => {
  it("narrows the items to the text, highlighting the first match", () => {
    const { controller } = multiSelect();
    controller.setInputValue("s");
    expect(controller.getItems().map((item) => item.value)).toEqual(["svelte"]);
    expect(controller.getState().highlightedIndex).toBe(0);
  });

  it("types a space, which on the trigger would choose", () => {
    const { controller, type } = multiSelect();
    controller.open();
    expect(type(" ").preventDefault).not.toHaveBeenCalled();
  });

  it("removes the last value on Backspace while it is empty", () => {
    const { controller, type } = multiSelect({ defaultValue: ["react", "svelte"] });
    expect(type("Backspace").preventDefault).toHaveBeenCalled();
    expect(controller.getValue()).toEqual(["react"]);
    controller.setInputValue("x");
    type("Backspace");
    expect(controller.getValue()).toEqual(["react"]);
  });

  it("offers text that matches nothing for creating, when allowed, and creates it on Enter", () => {
    const onCreate = vi.fn();
    const { controller, type } = multiSelect({ creatable: true, onCreate });
    controller.setInputValue(" Solid ");
    expect(controller.canCreate()).toBe(true);
    expect(type("Enter").preventDefault).toHaveBeenCalled();
    expect(onCreate).toHaveBeenCalledWith("Solid");
    expect(controller.getState().inputValue).toBe("");

    const plain = multiSelect();
    plain.controller.setInputValue("Solid");
    expect(plain.controller.canCreate()).toBe(false);
  });

  it("shows no items while loading", () => {
    const { controller, press } = multiSelect({ loading: true });
    press("ArrowDown");
    expect(controller.getItems()).toEqual([]);
    expect(controller.getState().highlightedIndex).toBe(-1);
  });
});

describe("multi-select: items", () => {
  it('marks a highlighted and a disabled item with `"true"`', () => {
    const { controller, press } = multiSelect();
    press("ArrowDown");
    expect(controller.getItemProps(0).attributes).toMatchObject({
      role: "option",
      "data-highlighted": "",
      "aria-selected": false,
    });
    expect(controller.getItemProps(1).attributes).toMatchObject({
      "data-disabled": "",
      "aria-disabled": true,
    });
  });

  it("chooses on a press, but not a disabled item", () => {
    const { controller } = multiSelect();
    controller.getItemProps(1).listeners?.click?.({});
    controller.getItemProps(2).listeners?.click?.({});
    expect(controller.getValue()).toEqual(["svelte"]);
    expect(controller.getItemProps(2).attributes).toMatchObject({
      "aria-selected": true,
      "data-selected": "",
    });
  });

  it("names a value by its item's label, or by itself", () => {
    const { controller } = multiSelect();
    expect(controller.labelOf("svelte")).toBe("Svelte");
    expect(controller.labelOf("solid")).toBe("solid");
  });
});

describe("multi-select: its words", () => {
  it("names the search field by the control's label, and says what the select-all option does", () => {
    let label: string | undefined = "Frameworks";
    const { controller } = multiSelect({ label: () => label });
    expect(controller.getInputProps().attributes?.["aria-label"]).toBe("Search Frameworks");
    label = undefined;
    expect(controller.getInputProps().attributes?.["aria-label"]).toBe("Search");
    expect(controller.getSelectAllText()).toBe("Select all");
    controller.toggleAll();
    expect(controller.getSelectAllText()).toBe("Deselect all");
  });

  it("says what the create option creates: the search text, trimmed", () => {
    const { controller } = multiSelect({ creatable: true });
    controller.setInputValue("  Qwik ");
    expect(controller.getCreateText()).toBe('Create "Qwik"');
  });

  it("speaks the locale", () => {
    const { controller } = multiSelect({ label: "框架", strings: zhCN.strings.multiSelect });
    expect(controller.getInputProps().attributes?.["aria-label"]).toBe("搜索框架");
    expect(controller.getSelectAllText()).toBe("全选");
  });
});

describe("multi-select grouped", () => {
  const mixed: readonly Framework[] = [
    { value: "react", label: "React", group: "JS" },
    { value: "svelte", label: "Svelte", group: "Compiler" },
    { value: "plain", label: "Plain" },
    { value: "vue", label: "Vue", group: "JS" },
  ];

  it("puts the items of one group together, groups in the order they first appear", () => {
    expect(inGroupOrder(mixed).map((item) => item.value)).toEqual([
      "react",
      "vue",
      "svelte",
      "plain",
    ]);
  });

  it("lists and walks the items group by group while grouped", () => {
    const { controller, press } = multiSelect({ items: mixed, grouped: true });
    controller.open();
    expect(controller.getItems().map((item) => item.value)).toEqual([
      "react",
      "vue",
      "svelte",
      "plain",
    ]);
    expect(
      controller.getGroups().map((group) => [group.label, group.items.map((entry) => entry.index)]),
    ).toEqual([
      ["JS", [0, 1]],
      ["Compiler", [2]],
      [undefined, [3]],
    ]);
    press("ArrowDown");
    press("ArrowDown");
    expect(controller.getState().highlightedIndex).toBe(1);
    // The same list while the owner gives the same items: nothing is rebuilt on each read.
    expect(controller.getItems()).toBe(controller.getItems());
  });

  it("gives one unlabelled group in the given order while not grouped, none while nothing shows", () => {
    const { controller } = multiSelect({ items: mixed });
    expect(controller.getGroups()).toEqual([
      { label: undefined, items: mixed.map((item, index) => ({ item, index })) },
    ]);
    controller.setInputValue("zzz");
    expect(controller.getGroups()).toEqual([]);
  });
});
