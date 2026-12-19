import { describe, expect, it } from "vitest";
import type { Component, Value } from "../catalog.js";
import { createDocument, type Document, readDocument } from "../document.js";
import { edit, openEditor, starter } from "../editor.js";
import { type PlanChild, type PlanNode, renderPlan } from "../plan.js";

interface Spec {
  c: Component;
  id?: string;
  props?: Record<string, Value>;
  text?: string;
  kids?: Spec[];
  slot?: string;
}
/** A document from a tree of specs: the root is "root", the rest are n1, n2… in order. */
function build(top: Spec, locale: "en" | "zh" = "en"): Document {
  const nodes: Record<string, unknown>[] = [];
  let serial = 0;
  const visit = (spec: Spec, isRoot = false): string => {
    const id = spec.id ?? (isRoot ? "root" : `n${++serial}`);
    const node: Record<string, unknown> = { id, component: spec.c };
    if (spec.props) node.props = spec.props;
    if (spec.slot) node.slot = spec.slot;
    nodes.push(node);
    if (spec.text !== undefined) node.children = spec.text;
    else if (spec.kids) node.children = spec.kids.map((kid) => visit(kid));
    return id;
  };
  visit(top, true);
  return readDocument({ ...createDocument(locale, "blank"), nodes });
}
const stack = (...kids: Spec[]): Spec => ({ c: "Stack", kids });
const plan = (top: Spec, locale: "en" | "zh" = "en") => renderPlan(build(top, locale));
const nodeAt = (parent: PlanNode, index: number): PlanNode => {
  const child: PlanChild | undefined = parent.children[index];
  if (typeof child !== "object") throw new Error(`No node at ${index}`);
  return child;
};
/** The first child of the root: the node under test. */
const only = (top: Spec, locale: "en" | "zh" = "en") => nodeAt(plan(stack(top), locale), 0);
const parts = (node: PlanNode) =>
  node.children.map((child) => (typeof child === "object" ? child.part : child));

describe("renderPlan props", () => {
  it("writes a prop under its own name when the catalog says nothing else", () => {
    expect(
      only({ c: "Button", text: "Go", props: { variant: "outline", disabled: true } }).props,
    ).toEqual({
      variant: "outline",
      disabled: true,
    });
  });

  it("renames the state prop to its default: defaultValue and defaultChecked", () => {
    expect(only({ c: "Input", props: { value: "x" } }).props).toMatchObject({ defaultValue: "x" });
    expect(only({ c: "Switch", props: { checked: true } }).props).toEqual({ defaultChecked: true });
  });

  it("writes a label as aria-label where the component has no visible one", () => {
    expect(only({ c: "Input", props: { label: "Name" } }).props).toEqual({ "aria-label": "Name" });
  });

  it("writes a text slot's prop as the slot's text", () => {
    const node = only({ c: "Switch", props: { onLabel: "On", offLabel: "Off" } });
    expect(node.props).toEqual({});
    expect(node.slots).toEqual({ onLabel: ["On"], offLabel: ["Off"] });
  });

  it("leaves an empty text slot out", () => {
    expect(only({ c: "Switch", props: { onLabel: "" } }).slots).toBeUndefined();
  });

  it("writes a prop on the part around the children when the catalog says so", () => {
    const select = only({ c: "Select", props: { label: "Pick" }, kids: [] });
    const trigger = nodeAt(select, 0);
    expect(trigger).toMatchObject({ part: "trigger", props: { "aria-label": "Pick" } });
    expect(select.props).toEqual({});
  });

  it("keeps the design node's id on the outermost plan node only", () => {
    const select = only({
      c: "Select",
      id: "pick",
      kids: [{ c: "Select.item", id: "one", props: { value: "a" }, text: "A" }],
    });
    expect(select.id).toBe("pick");
    expect(nodeAt(select, 0).id).toBeUndefined();
    expect(nodeAt(nodeAt(select, 1), 0).id).toBe("one");
  });

  it("writes the family and export of each node", () => {
    expect(only({ c: "Combobox", kids: [] })).toMatchObject({
      family: "AutoComplete",
      export: "AutoComplete",
    });
    expect(only({ c: "Heading", text: "H" })).toMatchObject({
      family: "Heading",
      export: "Heading",
      children: ["H"],
    });
  });

  it("leaves an empty text out of the children", () => {
    expect(only({ c: "Text", text: "" }).children).toEqual([]);
  });
});

describe("renderPlan dates and locale", () => {
  it("marks a calendar date as { $date }", () => {
    const calendar = only({ c: "Calendar", props: { value: "2026-03-04", min: "2026-01-01" } });
    expect(calendar.props).toMatchObject({
      defaultValue: { $date: "2026-03-04" },
      min: { $date: "2026-01-01" },
    });
  });

  it("does not mark a string that is not a date field", () => {
    expect(only({ c: "Input", props: { value: "2026-03-04" } }).props.defaultValue).toBe(
      "2026-03-04",
    );
  });

  it("passes the document's locale to a family that takes one", () => {
    expect(only({ c: "Calendar" }, "zh").props.locale).toBe("zh");
    expect(only({ c: "Calendar" }, "en").props.locale).toBe("en");
  });

  it("gives no locale to a family without one, nor to a part", () => {
    expect(only({ c: "Heading", text: "H" }, "zh").props.locale).toBeUndefined();
    const select = only(
      { c: "Select", kids: [{ c: "Select.item", props: { value: "a" }, text: "A" }] },
      "zh",
    );
    expect(nodeAt(nodeAt(select, 1), 0).props.locale).toBeUndefined();
  });
});

describe("renderPlan slots and lists", () => {
  it("puts a slotted child in `slots`, not in the children", () => {
    const alert = only({
      c: "Alert",
      kids: [
        { c: "Text", text: "hi" },
        { c: "Button", text: "Undo", slot: "action" },
      ],
    });
    expect(alert.children).toHaveLength(1);
    expect(alert.slots?.action).toHaveLength(1);
    expect(alert.slots?.action?.[0]).toMatchObject({ family: "Button", children: ["Undo"] });
  });

  it("turns list parts into items of the owner's data prop, with no plan node of their own", () => {
    const combobox = only({
      c: "Combobox",
      kids: [
        { c: "Combobox.item", props: { value: "a", label: "A" } },
        { c: "Combobox.item", props: { value: "b", label: "B", disabled: true } },
      ],
    });
    expect(combobox.children).toEqual([]);
    expect(combobox.props.options).toEqual([
      { value: "a", label: "A" },
      { value: "b", label: "B", disabled: true },
    ]);
  });

  it("gives a list its prop even with no items", () => {
    expect(only({ c: "Combobox", kids: [] }).props.options).toEqual([]);
  });

  it("nests a tree's items and renames value to id", () => {
    const tree = only({
      c: "TreeView",
      kids: [
        {
          c: "TreeView.item",
          props: { value: "p", label: "P" },
          kids: [{ c: "TreeView.item", props: { value: "c", label: "C" } }],
        },
        { c: "TreeView.item", props: { value: "q", label: "Q" } },
      ],
    });
    expect(tree.props.nodes).toEqual([
      { id: "p", label: "P", children: [{ id: "c", label: "C" }] },
      { id: "q", label: "Q" },
    ]);
  });
});

describe("renderPlan structural shapes", () => {
  it("Select: a trigger with the chosen item's text, and the items in the content", () => {
    const select = only({
      c: "Select",
      props: { label: "Pick", value: "b" },
      kids: [
        { c: "Select.item", props: { value: "a" }, text: "A" },
        { c: "Select.item", props: { value: "b" }, text: "B" },
      ],
    });
    expect(select.props).toEqual({ defaultValue: "b" });
    expect(parts(select)).toEqual(["trigger", "content"]);
    const trigger = nodeAt(select, 0);
    expect(nodeAt(trigger, 0)).toMatchObject({ part: "value", props: { placeholder: "B" } });
    expect(nodeAt(select, 1).children.map((item) => (item as PlanNode).part)).toEqual([
      "item",
      "item",
    ]);
  });

  it("Select: the placeholder prop shows when no item is chosen", () => {
    const select = only({
      c: "Select",
      props: { placeholder: "Choose" },
      kids: [{ c: "Select.item", props: { value: "a" }, text: "A" }],
    });
    expect(nodeAt(nodeAt(select, 0), 0).props).toEqual({ placeholder: "Choose" });
  });

  it("Stepper: numbers the steps and puts a separator between two", () => {
    const stepper = only({
      c: "Stepper",
      props: { activeStep: 1 },
      kids: ["One", "Two", "Three"].map((label) => ({
        c: "Stepper.step" as Component,
        props: { label },
      })),
    });
    expect(parts(stepper)).toEqual(["step", "separator", "step", "separator", "step"]);
    expect(stepper.children.map((child) => (child as PlanNode).props.index)).toEqual([
      0, 0, 1, 1, 2,
    ]);
    expect(stepper.props).toEqual({ activeStep: 1 });
  });

  it("Tabs: starts on the first trigger unless a value is given", () => {
    const tabs = (props?: Record<string, Value>): Spec => ({
      c: "Tabs",
      ...(props ? { props } : {}),
      kids: [
        {
          c: "Tabs.list",
          kids: ["one", "two"].map((value) => ({
            c: "Tabs.trigger" as Component,
            props: { value },
            text: value,
          })),
        },
        { c: "Tabs.content", props: { value: "one" }, kids: [] },
      ],
    });
    expect(only(tabs()).props).toEqual({ defaultValue: "one" });
    expect(only(tabs({ value: "two" })).props).toEqual({ defaultValue: "two" });
  });

  it("Slider: one value is a number, two a range, anything else none", () => {
    const value = (list: number[]) => only({ c: "Slider", props: { value: list } }).props;
    expect(value([30])).toEqual({ defaultValue: 30 });
    expect(value([10, 20])).toEqual({ defaultValue: [10, 20] });
    expect(value([1, 2, 3])).toEqual({});
  });

  it("ToggleGroup: a single group takes the first value, a multiple group keeps the list", () => {
    const group = (type: string, value: string[]) =>
      only({
        c: "ToggleGroup",
        props: { type, value },
        kids: [{ c: "ToggleGroup.item", props: { value: "a" }, text: "A" }],
      }).props;
    expect(group("single", ["a", "b"]).defaultValue).toBe("a");
    expect(group("single", [])).not.toHaveProperty("defaultValue");
    expect(group("multiple", ["a", "b"]).defaultValue).toEqual(["a", "b"]);
  });

  it("Combobox: allows no custom value", () => {
    expect(only({ c: "Combobox", kids: [] }).props.allowCustomValue).toBe(false);
  });
});

describe("renderPlan", () => {
  it("renders the root's children in order, each as its own plan node", () => {
    const root = plan(
      stack({ c: "Heading", text: "A" }, { c: "Divider" }, { c: "Text", text: "B" }),
    );
    expect(root.children.map((child) => (child as PlanNode).family)).toEqual([
      "Heading",
      "Divider",
      "Text",
    ]);
    expect(root.id).toBe("root");
  });

  it("is plain data: it survives a JSON round trip", () => {
    const root = plan(
      stack({ c: "Calendar", props: { value: "2026-03-04" } }, { c: "Combobox", kids: [] }),
    );
    expect(JSON.parse(JSON.stringify(root))).toEqual(root);
  });
});

describe("renderPlan of the opt-in components", () => {
  /** The plan of a component as the palette adds it. */
  function started(name: Component, props?: Record<string, Value>): PlanNode {
    let state = openEditor(createDocument("en", "blank"));
    for (const command of starter(state.doc, name, { parent: "root", index: 0 }))
      state = edit(state, command);
    for (const [key, value] of Object.entries(props ?? {}))
      state = edit(state, { type: "prop", id: "n1", key, value });
    return nodeAt(renderPlan(state.doc), 0);
  }

  it("gives a trigger its one Button and says how the Button takes the trigger's element", () => {
    const dialog = started("Dialog");
    const trigger = nodeAt(dialog, 0);
    expect(trigger).toMatchObject({ part: "trigger", export: "DialogTrigger", merge: "asChild" });
    expect(trigger.children).toHaveLength(1);
    expect(nodeAt(trigger, 0)).toMatchObject({ family: "Button", export: "Button" });
    expect(nodeAt(started("Tooltip"), 0)).toMatchObject({
      export: "TooltipTrigger",
      merge: "child",
    });
  });

  it("gives an overlay's content its title first", () => {
    const content = nodeAt(started("Dialog"), 1);
    expect(content.export).toBe("DialogContent");
    expect(parts(content)).toEqual(["title", "description", "close"]);
  });

  it("starts an overlay open through its family's own initial state, and only there", () => {
    expect(started("Dialog", { open: true }).props).toEqual({ defaultOpen: true });
    expect(started("Menu", { open: true }).props).toMatchObject({ defaultOpen: true });
    // A command palette has no uncontrolled default: its `open` is where it starts.
    expect(started("CommandPalette", { open: true }).props).toMatchObject({ open: true });
  });

  it("writes a menu's items in its content, as MenuContent numbers them", () => {
    const content = nodeAt(started("Menu"), 1);
    expect(content.export).toBe("MenuContent");
    expect(content.children.map((child) => (child as PlanNode).export)).toEqual([
      "MenuItem",
      "MenuSeparator",
      "MenuLabel",
      "MenuGroup",
    ]);
  });

  it("starts a Sidebar with its header, its body holding a named group, and its footer", () => {
    const exports = (node: PlanNode) => node.children.map((child) => (child as PlanNode).export);
    const sidebar = started("Sidebar");
    expect(exports(sidebar)).toEqual([
      "SidebarTrigger",
      "SidebarHeader",
      "SidebarContent",
      "SidebarFooter",
    ]);
    const body = nodeAt(sidebar, 2);
    expect(exports(body)).toEqual(["SidebarGroup"]);
    expect(exports(nodeAt(body, 0))).toEqual(["SidebarGroupLabel", "SidebarItem"]);
  });

  it("places a part in the part it sits in: an app bar's link in its navigation", () => {
    const bar = started("AppBar");
    const nav = bar.children.find((child) => typeof child === "object" && child.part === "nav");
    expect((nav as PlanNode).children.map((child) => (child as PlanNode).export)).toEqual([
      "AppBarLink",
    ]);
  });

  it("renders a submenu's items as the sidebar's own items, inside a sidebar's group", () => {
    let state = openEditor(createDocument("en", "blank"));
    for (const command of starter(state.doc, "Sidebar", { parent: "root", index: 0 }))
      state = edit(state, command);
    const group = state.doc.nodes.find((node) => node.component === "Sidebar.group");
    for (const command of starter(state.doc, "SidebarSubMenu", {
      parent: group?.id ?? "",
      index: 0,
    }))
      state = edit(state, command);
    const find = (node: PlanNode): PlanNode | undefined =>
      node.export === "SidebarSubMenu"
        ? node
        : node.children.reduce<PlanNode | undefined>(
            (found, child) => found ?? (typeof child === "object" ? find(child) : undefined),
            undefined,
          );
    const submenu = find(renderPlan(state.doc));
    const item = nodeAt(submenu as PlanNode, 0);
    expect(item).toMatchObject({ family: "Sidebar", part: "item", export: "SidebarItem" });
  });

  it("gives a command palette's items as data", () => {
    const palette = started("CommandPalette");
    expect(palette.children).toEqual([]);
    expect(palette.props.items).toEqual([expect.objectContaining({ label: expect.any(String) })]);
  });
});
