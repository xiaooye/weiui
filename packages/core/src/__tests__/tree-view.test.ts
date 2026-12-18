import { describe, expect, it, vi } from "vitest";
import {
  createTreeViewController,
  type PartElement,
  type TreeViewNode,
  type TreeViewOptions,
} from "../index";

const nodes: TreeViewNode[] = [
  {
    id: "1",
    label: "Root",
    children: [
      { id: "1.1", label: "Child 1" },
      { id: "1.2", label: "Child 2" },
    ],
  },
  { id: "2", label: "Leaf" },
  { id: "3", label: "Disabled", disabled: true },
];

function tree(options: Partial<TreeViewOptions> = {}) {
  return createTreeViewController({ id: "t", nodes, ...options });
}

/**
 * The page of a tree, as far as the controller reads it: a root, and one treeitem per row the tree
 * shows now. Rows are asked for afresh, as the page re-renders after a change.
 */
function page(controller: ReturnType<typeof tree>) {
  const focused: string[] = [];
  const rowIds = () => {
    const out: string[] = [];
    const walk = (among: readonly TreeViewNode[]) => {
      for (const node of among) {
        out.push(node.id);
        if (controller.isBranch(node) && controller.isExpanded(node.id))
          walk(controller.childrenOf(node));
      }
    };
    walk(controller.getNodes());
    return out;
  };
  const root: PartElement = {
    focus: vi.fn(),
    closest: () => root,
    querySelectorAll: () => rowIds().map(item),
  };
  function item(id: string): PartElement {
    return {
      focus: () => focused.push(id),
      closest: () => root,
      querySelectorAll: () => [],
    };
  }
  const press = (id: string, key: string, extra: Record<string, unknown> = {}) => {
    const node = findNode(controller.getNodes(), id);
    if (node === undefined) throw new Error(`no node ${id}`);
    const element = item(id);
    const event = {
      key,
      currentTarget: element,
      target: element,
      preventDefault: vi.fn(),
      ...extra,
    };
    controller.getItemProps(node).listeners?.keydown?.(event);
    return event;
  };
  return { focused, press };
}

function findNode(among: readonly TreeViewNode[], id: string): TreeViewNode | undefined {
  for (const node of among) {
    if (node.id === id) return node;
    const found = findNode(node.children ?? [], id);
    if (found) return found;
  }
  return undefined;
}

const node = (id: string) => {
  const found = findNode(nodes, id);
  if (found === undefined) throw new Error(`no node ${id}`);
  return found;
};

describe("tree view: expanding", () => {
  it("opens and closes a branch, and reports the open branches", () => {
    const onExpandedChange = vi.fn();
    const controller = tree({ onExpandedChange });
    controller.toggle("1");
    expect(controller.isExpanded("1")).toBe(true);
    expect(onExpandedChange).toHaveBeenLastCalledWith(["1"]);
    controller.toggle("1");
    expect(controller.isExpanded("1")).toBe(false);
    expect(onExpandedChange).toHaveBeenLastCalledWith([]);
  });

  it("only asks, while the owner holds the open branches", () => {
    let held: string[] | undefined = [];
    const onExpandedChange = vi.fn();
    const controller = tree({ expanded: () => held, onExpandedChange });
    controller.toggle("1");
    expect(onExpandedChange).toHaveBeenCalledWith(["1"]);
    expect(controller.isExpanded("1")).toBe(false);
    held = ["1"];
    expect(controller.isExpanded("1")).toBe(true);
    held = undefined;
    expect(controller.isExpanded("1")).toBe(false);
  });

  it("loads a lazy branch's children once, when it first opens", async () => {
    const loaded = [{ id: "x.1", label: "Loaded" }];
    const loadChildren = vi.fn(() => Promise.resolve(loaded));
    const lazy = { id: "x", label: "Lazy", hasChildren: true };
    const controller = tree({ nodes: [lazy], loadChildren });
    expect(controller.isBranch(lazy)).toBe(true);
    controller.toggle("x");
    expect(controller.isLoading("x")).toBe(true);
    await vi.waitFor(() => expect(controller.isLoading("x")).toBe(false));
    expect(controller.childrenOf(lazy)).toEqual(loaded);
    controller.toggle("x");
    controller.toggle("x");
    expect(loadChildren).toHaveBeenCalledTimes(1);
  });

  it("loads nothing for a branch that has its children, or without a loader", () => {
    const loadChildren = vi.fn(() => undefined);
    const controller = tree({
      nodes: [{ id: "x", label: "Lazy", hasChildren: true }],
      loadChildren,
    });
    controller.toggle("x");
    expect(controller.isLoading("x")).toBe(false);
    tree({ loadChildren }).toggle("1");
    expect(loadChildren).toHaveBeenCalledTimes(1);
  });
});

describe("tree view: selection", () => {
  it("reports a single choice and shows the owner's", () => {
    let selected: string | undefined;
    const onSelectedChange = vi.fn();
    const controller = tree({ selected: () => selected, onSelectedChange });
    controller.select("2");
    expect(onSelectedChange).toHaveBeenCalledWith("2");
    expect(controller.isSelected("2")).toBe(false);
    selected = "2";
    expect(controller.isSelected("2")).toBe(true);
  });

  it("takes nodes in and lets them go in a multiple selection", () => {
    const onSelectedIdsChange = vi.fn();
    const onSelectedChange = vi.fn();
    const controller = tree({ selectionMode: "multiple", onSelectedIdsChange, onSelectedChange });
    controller.select("1.1");
    controller.select("2");
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(["1.1", "2"]);
    expect(onSelectedChange).toHaveBeenCalledTimes(2);
    controller.select("1.1");
    expect(onSelectedIdsChange).toHaveBeenLastCalledWith(["2"]);
    expect(controller.isSelected("2")).toBe(true);
  });

  it("checks a branch with everything below it, and shows a part-checked branch as mixed", () => {
    const controller = tree({ selectionMode: "multiple", checkboxes: true });
    controller.toggleCheck("1");
    expect(controller.checkState(node("1"))).toBe("checked");
    expect(controller.isSelected("1.2")).toBe(true);
    controller.toggleCheck("1.1");
    expect(controller.checkState(node("1"))).toBe("indeterminate");
    controller.toggleCheck("1");
    expect(controller.checkState(node("1"))).toBe("checked");
    controller.toggleCheck("1");
    expect(controller.checkState(node("1"))).toBe("unchecked");
  });

  it("a click opens a branch and chooses it, or checks it in a tree of checkboxes", () => {
    const onSelectedChange = vi.fn();
    const plain = tree({ onSelectedChange });
    plain.getItemProps(node("1")).listeners?.click?.({});
    expect(plain.isExpanded("1")).toBe(true);
    expect(onSelectedChange).toHaveBeenCalledWith("1");

    const checked = tree({ checkboxes: true, onSelectedChange: vi.fn() });
    checked.getItemProps(node("2")).listeners?.click?.({});
    expect(checked.checkState(node("2"))).toBe("checked");

    // A disabled row chooses nothing.
    plain.getItemProps(node("3")).listeners?.click?.({});
    expect(onSelectedChange).not.toHaveBeenCalledWith("3");

    // A press in a child's treeitem goes up to its parent's, which leaves it to the child.
    const parent = { closest: () => null, querySelectorAll: () => [], focus: vi.fn() };
    const child = { closest: () => ({}), querySelectorAll: () => [], focus: vi.fn() };
    plain.getItemProps(node("2")).listeners?.click?.({ target: child, currentTarget: parent });
    expect(onSelectedChange).not.toHaveBeenCalledWith("2");
  });

  it("puts focus on the treeitem itself; its row takes none, and a disabled one none at all", () => {
    const controller = tree();
    expect(controller.getItemProps(node("1")).attributes).toMatchObject({ tabindex: 0 });
    expect(controller.getItemProps(node("2")).attributes).toMatchObject({ tabindex: -1 });
    expect(controller.getItemProps(node("3")).attributes?.tabindex).toBeUndefined();
    const row = controller.getTriggerProps(node("1"), 0);
    expect(row.attributes?.tabindex).toBeUndefined();
    expect(row.attributes?.type).toBeUndefined();
    expect(row.listeners).toBeUndefined();
  });

  it("a press on the checkbox checks, and goes no further than the checkbox", () => {
    const controller = tree({ checkboxes: true });
    const stopPropagation = vi.fn();
    const listeners = controller.getCheckboxProps(node("2")).listeners;
    const event = { stopPropagation, target: null };
    listeners?.change?.(event);
    listeners?.click?.(event);
    expect(stopPropagation).toHaveBeenCalledTimes(2);
    expect(controller.checkState(node("2"))).toBe("checked");
  });
});

describe("tree view: keyboard", () => {
  it("walks the rows with the arrows, Home and End, passing over a disabled one, and does not wrap", () => {
    const controller = tree({ defaultExpanded: ["1"] });
    const { focused, press } = page(controller);
    expect(press("1", "ArrowDown").preventDefault).toHaveBeenCalled();
    press("1.1", "ArrowUp");
    // The last row is disabled: End stops on the last that is not.
    press("1", "End");
    press("2", "Home");
    press("1", "ArrowUp");
    press("2", "ArrowDown");
    expect(focused).toEqual(["1.1", "1", "2", "1"]);
  });

  it("passes over a disabled row between two others", () => {
    const controller = tree({
      nodes: [
        { id: "a", label: "A" },
        { id: "b", label: "B", disabled: true },
        { id: "c", label: "C" },
      ],
    });
    const { focused, press } = page(controller);
    press("a", "ArrowDown");
    press("c", "ArrowUp");
    expect(focused).toEqual(["c", "a"]);
  });

  it("leaves a key from inside a row alone: a nested row's, or its checkbox's", () => {
    const controller = tree({ defaultExpanded: ["1"] });
    const event = {
      key: "ArrowDown",
      currentTarget: {},
      target: {},
      preventDefault: vi.fn(),
    };
    controller.getItemProps(node("1")).listeners?.keydown?.(event);
    expect(event.preventDefault).not.toHaveBeenCalled();
  });

  it("opens with the right arrow, then goes in; closes with the left, then goes up", () => {
    const controller = tree();
    const { focused, press } = page(controller);
    press("1", "ArrowRight");
    expect(controller.isExpanded("1")).toBe(true);
    press("1", "ArrowRight");
    expect(focused).toEqual(["1.1"]);
    press("1.1", "ArrowLeft");
    expect(focused).toEqual(["1.1", "1"]);
    press("1", "ArrowLeft");
    expect(controller.isExpanded("1")).toBe(false);
    press("2", "ArrowRight");
    press("2", "ArrowLeft");
    expect(focused).toEqual(["1.1", "1"]);
  });

  it("chooses with Enter or Space, without the row's click", () => {
    const onSelectedChange = vi.fn();
    const controller = tree({ onSelectedChange });
    const { press } = page(controller);
    expect(press("1", "Enter").preventDefault).toHaveBeenCalled();
    press("2", " ");
    expect(onSelectedChange.mock.calls).toEqual([["1"], ["2"]]);
    expect(controller.isExpanded("1")).toBe(false);
  });

  it("checks with Enter in a tree of checkboxes", () => {
    const controller = tree({ checkboxes: true });
    page(controller).press("2", "Enter");
    expect(controller.checkState(node("2"))).toBe("checked");
  });

  it("finds a row by its label as it is typed, and skips one that cannot be chosen", () => {
    const controller = tree({ defaultExpanded: ["1"] });
    const { focused, press } = page(controller);
    press("1", "c", { timeStamp: 0 });
    press("1.1", "c", { timeStamp: 100 });
    // Typed after a pause: a new search, from the row that has focus.
    press("1.2", "l", { timeStamp: 1000 });
    press("2", "d", { timeStamp: 2000 });
    expect(focused).toEqual(["1.1", "1.2", "2"]);
    expect(
      press("2", "a", { ctrlKey: true, timeStamp: 3000 }).preventDefault,
    ).not.toHaveBeenCalled();
  });
});

describe("tree view: ARIA", () => {
  it("names the tree, and says when it takes many", () => {
    expect(tree().getRootProps().attributes).toMatchObject({
      role: "tree",
      "aria-label": "Tree view",
      "aria-multiselectable": undefined,
    });
    expect(
      tree({ label: "Files", selectionMode: "multiple" }).getRootProps().attributes,
    ).toMatchObject({
      "aria-label": "Files",
      "aria-multiselectable": true,
    });
  });

  it("marks rows as open, chosen and disabled", () => {
    const controller = tree({ defaultExpanded: ["1"], selected: () => "1.1" });
    expect(controller.getItemProps(node("1")).attributes).toMatchObject({
      role: "treeitem",
      "aria-expanded": true,
      "aria-selected": false,
      "data-state": "open",
      "data-tree-node-id": "1",
    });
    expect(controller.getItemProps(node("2")).attributes?.["aria-expanded"]).toBeUndefined();
    expect(controller.getItemProps(node("1.1")).attributes?.["aria-selected"]).toBe(true);
    expect(controller.getItemProps(node("3")).attributes?.["aria-disabled"]).toBe(true);
    expect(controller.getBranchProps(node("1")).attributes?.role).toBe("group");
    expect(controller.getIndicatorProps(node("1")).attributes?.["data-expanded"]).toBe("");
    expect(controller.getIndicatorProps(node("2")).attributes?.["data-leaf"]).toBe("");
  });

  it("gives Tab one row: the chosen one that shows, or else the first", () => {
    const stops = (controller: ReturnType<typeof tree>, ids: string[]) =>
      ids.filter((id) => controller.getItemProps(node(id)).attributes?.tabindex === 0);
    expect(stops(tree(), ["1", "2", "3"])).toEqual(["1"]);
    expect(stops(tree({ selected: () => "2" }), ["1", "2", "3"])).toEqual(["2"]);
    // A chosen row inside a closed branch does not show: the first row keeps the stop.
    expect(stops(tree({ selected: () => "1.1" }), ["1", "1.1", "2"])).toEqual(["1"]);
    const many = tree({ selectionMode: "multiple", defaultSelectedIds: ["2", "1"] });
    expect(stops(many, ["1", "2", "3"])).toEqual(["1"]);
    expect(
      stops(tree({ nodes: [nodes[2] as TreeViewNode, nodes[1] as TreeViewNode] }), ["3", "2"]),
    ).toEqual(["2"]);
  });

  it("indents by depth, and names each checkbox", () => {
    const controller = tree();
    expect(controller.getTriggerProps(node("1.1"), 1).style).toEqual({ "--wui-tree-depth": "1" });
    // Without a depth, the tree finds it.
    expect(controller.getTriggerProps(node("1.1")).attributes?.["data-depth"]).toBe(1);
    expect(controller.getTriggerProps(node("1")).attributes?.["data-depth"]).toBe(0);
    expect(controller.getCheckboxProps(node("2")).attributes).toMatchObject({
      type: "checkbox",
      checked: false,
      "aria-label": "Check Leaf",
      tabindex: -1,
    });
  });
});
