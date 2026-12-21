import { describe, expect, it, vi } from "vitest";
import { type CollectionItem, createTransferController, type TransferOptions } from "../index";

const sourceItems: CollectionItem[] = [
  { value: "a", label: "Apple" },
  { value: "b", label: "Banana" },
  { value: "c", label: "Cherry", disabled: true },
  { value: "d", label: "Date" },
];

function transfer(overrides: Partial<TransferOptions> = {}) {
  const onTargetValuesChange = vi.fn();
  const controller = createTransferController({
    id: "t",
    sourceItems,
    onTargetValuesChange,
    ...overrides,
  });
  const values = (side: "source" | "target") => controller.getItems(side).map((item) => item.value);
  const key = (side: "source" | "target", key: string) => {
    const event = { key, preventDefault: vi.fn() };
    controller.getListProps(side).listeners?.keydown?.(event);
    return event;
  };
  const click = (side: "source" | "target", index: number) =>
    controller.getItemProps(side, index).listeners?.click?.({ target: {} });
  const press = (from: "source" | "target", which: "checked" | "all") =>
    controller.getMoveTriggerProps(from, which).listeners?.click?.({});
  return { controller, onTargetValuesChange, values, key, click, press };
}

describe("transfer: lists", () => {
  it("splits the items by the target values, the target in their order", () => {
    const { values } = transfer({ defaultTargetValues: ["d", "a"] });
    expect(values("source")).toEqual(["b", "c"]);
    expect(values("target")).toEqual(["d", "a"]);
  });

  it("takes target-only items, and ignores a value no item has", () => {
    const { values } = transfer({
      targetItems: [
        { value: "z", label: "Zucchini" },
        { value: "a", label: "Other apple" },
      ],
      defaultTargetValues: ["z", "missing"],
    });
    expect(values("target")).toEqual(["z"]);
    expect(values("source")).toEqual(["a", "b", "c", "d"]);
  });

  it("starts the target-only items on the target side when given no target values", () => {
    const { values } = transfer({ targetItems: [{ value: "z", label: "Zucchini" }] });
    expect(values("target")).toEqual(["z"]);
    expect(values("source")).toEqual(["a", "b", "c", "d"]);
  });

  it("takes no target-only items from an accessor that gives none", () => {
    const { values } = transfer({ targetItems: () => undefined, defaultTargetValues: ["a"] });
    expect(values("target")).toEqual(["a"]);
    expect(values("source")).toEqual(["b", "c", "d"]);
  });

  it("narrows each list by its own search, with the owner's filter or by label", () => {
    const { controller, values } = transfer({ defaultTargetValues: ["d"] });
    controller.setSearch("source", "AN");
    expect(values("source")).toEqual(["b"]);
    expect(values("target")).toEqual(["d"]);
    const startsWith = transfer({ filter: () => (text, item) => item.label.startsWith(text) });
    startsWith.controller.setSearch("source", "D");
    expect(startsWith.values("source")).toEqual(["d"]);
  });
});

describe("transfer: checking", () => {
  it("toggles an item by a press, but not a disabled one", () => {
    const { controller, click } = transfer();
    click("source", 0);
    expect(controller.isChecked("source", "a")).toBe(true);
    click("source", 2);
    expect(controller.isChecked("source", "c")).toBe(false);
    click("source", 0);
    expect(controller.isChecked("source", "a")).toBe(false);
  });

  it("leaves a press on the item's own box to that box's change, so it toggles once", () => {
    const { controller } = transfer();
    const box = { focus: vi.fn(), querySelectorAll: () => [], closest: () => box };
    controller.getItemCheckboxProps("source", 0).listeners?.change?.({ target: box });
    controller.getItemProps("source", 0).listeners?.click?.({ target: box });
    expect(controller.isChecked("source", "a")).toBe(true);
  });

  it("checks all the items that can move, whatever the search shows, and reports mixed", () => {
    const { controller, click } = transfer();
    expect(controller.getCheckedState("source")).toBe(false);
    click("source", 0);
    expect(controller.getCheckedState("source")).toBe("mixed");
    controller.setSearch("source", "apple");
    controller.getSelectAllProps("source").listeners?.change?.({});
    expect(controller.getState().checked.source).toEqual(["a", "b", "d"]);
    expect(controller.getCheckedState("source")).toBe(true);
    expect(controller.getSelectAllProps("source").attributes?.checked).toBe(true);
    controller.getSelectAllProps("source").listeners?.change?.({});
    expect(controller.getState().checked.source).toEqual([]);
  });

  it("disables select-all on a side with nothing that can move", () => {
    const { controller } = transfer();
    expect(controller.getSelectAllProps("target").attributes).toMatchObject({
      disabled: true,
      "aria-label": "Select all selected",
    });
  });

  it("counts the checked values against the items shown", () => {
    const { controller, click } = transfer();
    click("source", 0);
    controller.setSearch("source", "b");
    expect(controller.getCount("source")).toEqual({ checked: 1, shown: 1 });
  });
});

describe("transfer: moving", () => {
  it("moves the checked items across, and clears what was checked", () => {
    const { controller, click, press, values, onTargetValuesChange } = transfer();
    expect(controller.canMove("source", "checked")).toBe(false);
    click("source", 1);
    click("source", 0);
    press("source", "checked");
    // In the order of the list, after what was there.
    expect(onTargetValuesChange).toHaveBeenCalledWith(["a", "b"], {
      source: [sourceItems[2], sourceItems[3]],
      target: [sourceItems[0], sourceItems[1]],
    });
    expect(values("target")).toEqual(["a", "b"]);
    expect(controller.getState().checked.source).toEqual([]);

    click("target", 0);
    press("target", "checked");
    expect(values("target")).toEqual(["b"]);
    expect(values("source")).toEqual(["a", "c", "d"]);
  });

  it("moves all that can move, leaving disabled items where they are", () => {
    const { press, values } = transfer({ defaultTargetValues: ["c"] });
    press("source", "all");
    expect(values("target")).toEqual(["c", "a", "b", "d"]);
    press("target", "all");
    expect(values("target")).toEqual(["c"]);
    expect(values("source")).toEqual(["a", "b", "d"]);
  });

  it("disables a move button with nothing to do", () => {
    const { controller, click } = transfer({ defaultTargetValues: ["c"] });
    const trigger = (from: "source" | "target", which: "checked" | "all") =>
      controller.getMoveTriggerProps(from, which).attributes;
    expect(trigger("target", "all")).toMatchObject({ disabled: true, "data-disabled": "" });
    expect(trigger("source", "all")).toMatchObject({
      disabled: false,
      "aria-label": "Move all to target",
      type: "button",
    });
    expect(trigger("source", "checked")).toMatchObject({
      disabled: true,
      "aria-label": "Move selected to target",
    });
    click("source", 0);
    expect(trigger("source", "checked")?.disabled).toBe(false);
    expect(trigger("target", "checked")?.["aria-label"]).toBe("Move selected to source");
    expect(trigger("target", "all")?.["aria-label"]).toBe("Move all to source");
  });

  it("only reports a move to an owner that holds the target values", () => {
    let held: string[] = [];
    const { controller, click, press, values, onTargetValuesChange } = transfer({
      targetValues: () => held,
    });
    click("source", 0);
    press("source", "checked");
    expect(onTargetValuesChange).toHaveBeenCalledWith(["a"], expect.anything());
    expect(values("target")).toEqual([]);
    held = ["a"];
    expect(values("target")).toEqual(["a"]);
    expect(controller.getState().targetValues).toEqual([]);
  });
});

describe("transfer: pointer", () => {
  it("makes the item a press lands on the list's active one, its own box included", () => {
    const { controller, click, key } = transfer();
    click("source", 3);
    expect(controller.getListProps("source").attributes?.["aria-activedescendant"]).toBe(
      "t-source-item-d",
    );
    key("source", "ArrowUp");
    expect(controller.getListProps("source").attributes?.["aria-activedescendant"]).toBe(
      "t-source-item-c",
    );
    const box = { getAttribute: () => null, closest: () => null };
    controller.getItemCheckboxProps("source", 1).listeners?.change?.({ target: box });
    expect(controller.getListProps("source").attributes?.["aria-activedescendant"]).toBe(
      "t-source-item-b",
    );
  });

  it("puts focus on the list a pressed item belongs to", () => {
    const list = { focus: vi.fn() };
    const item = { closest: (selector: string) => (selector.includes('"list"') ? list : null) };
    const { controller } = transfer();
    controller.getItemProps("source", 0).listeners?.click?.({ target: {}, currentTarget: item });
    expect(list.focus).toHaveBeenCalledTimes(1);
  });
});

describe("transfer: keyboard", () => {
  it("walks a list with the arrows, Home and End, stopping at the ends", () => {
    const { controller, key } = transfer();
    expect(key("source", "ArrowUp").preventDefault).toHaveBeenCalled();
    expect(controller.getState().focused.source).toBe(0);
    key("source", "ArrowDown");
    key("source", "ArrowDown");
    expect(controller.getState().focused.source).toBe(2);
    key("source", "End");
    key("source", "ArrowDown");
    expect(controller.getState().focused.source).toBe(3);
    key("source", "Home");
    expect(controller.getState().focused.source).toBe(0);
  });

  it("toggles the focused item with Space or Enter, but not a disabled one", () => {
    const { controller, key } = transfer();
    key("source", " ");
    expect(controller.isChecked("source", "a")).toBe(true);
    key("source", "Enter");
    expect(controller.isChecked("source", "a")).toBe(false);
    controller.focusItem("source", 2);
    expect(key("source", " ").preventDefault).toHaveBeenCalled();
    expect(controller.isChecked("source", "c")).toBe(false);
  });

  it("leaves other keys, and every key on an empty list, alone", () => {
    const { key } = transfer();
    expect(key("source", "a").preventDefault).not.toHaveBeenCalled();
    expect(key("target", "ArrowDown").preventDefault).not.toHaveBeenCalled();
  });
});

describe("transfer: ARIA", () => {
  it("names the parts and points the list at the focused item", () => {
    const { controller, key } = transfer({ sourceTitle: "Fruit" });
    expect(controller.getRootProps().attributes).toMatchObject({
      role: "group",
      "aria-label": "Transfer list",
    });
    key("source", "ArrowDown");
    expect(controller.getListProps("source").attributes).toMatchObject({
      role: "listbox",
      "aria-label": "Available items",
      "aria-multiselectable": "true",
      "aria-activedescendant": "t-source-item-b",
      tabindex: 0,
    });
    expect(controller.getListProps("target").attributes).toMatchObject({
      "aria-label": "Selected items",
      "aria-activedescendant": undefined,
    });
    expect(controller.getSelectAllProps("source").attributes?.["aria-label"]).toBe(
      "Select all fruit",
    );
    expect(controller.getSearchProps("source").attributes).toMatchObject({
      type: "text",
      "aria-label": "Search fruit",
      value: "",
    });
  });

  it("marks items checked, focused and disabled", () => {
    const { controller, click } = transfer();
    click("source", 0);
    expect(controller.getItemProps("source", 0).attributes).toMatchObject({
      id: "t-source-item-a",
      role: "option",
      "aria-selected": true,
      "data-selected": "",
      "data-focused": "",
    });
    expect(controller.getItemProps("source", 2).attributes).toMatchObject({
      "aria-selected": false,
      "aria-disabled": true,
      "data-disabled": "",
      "data-focused": undefined,
    });
    expect(controller.getItemProps("source", 1).attributes?.["aria-disabled"]).toBeUndefined();
    expect(controller.getItemCheckboxProps("source", 2).attributes).toMatchObject({
      type: "checkbox",
      checked: false,
      disabled: true,
      // Nothing in an option takes focus or a press: the box only shows the item's state.
      inert: true,
      "aria-hidden": "true",
    });
  });
});
