import { describe, expect, it } from "vitest";
import { type Component, catalog, components, holdsText, isContainer, takes } from "../catalog.js";
import {
  checkDocument,
  createDocument,
  type DesignNode,
  type Document,
  makeNode,
} from "../document.js";
import {
  type Command,
  canPlace,
  childrenOf,
  type Editor,
  edit,
  openEditor,
  parentOf,
  refuse,
  starter,
  stepLayer,
  subtree,
} from "../editor.js";

const start = (locale: "en" | "zh" = "en") => openEditor(createDocument(locale));
const run = (state: Editor, ...commands: Command[]) => commands.reduce(edit, state);
function get(doc: Document, id: string): DesignNode {
  const node = doc.nodes.find((item) => item.id === id);
  if (!node) throw new Error(`No node ${id}`);
  return node;
}
const order = (doc: Document, id = "root") => childrenOf(get(doc, id));
const at = (parent: string, index: number) => ({ parent, index });
const insert = (component: Component, where: { parent: string; index: number }, id?: string) =>
  ({ type: "insert", component, at: where, ...(id ? { id } : {}) }) as const;

describe("insert", () => {
  it("adds a node at the index and selects it", () => {
    const state = run(start(), insert("Divider", at("root", 1)));
    expect(order(state.doc)).toEqual(["title", "n1", "detail", "updates", "save"]);
    expect(get(state.doc, "n1").component).toBe("Divider");
    expect(state.selected).toBe("n1");
  });

  it("assigns the next free id", () => {
    const state = run(start(), insert("Divider", at("root", 0)), insert("Divider", at("root", 0)));
    expect(order(state.doc).slice(0, 2)).toEqual(["n2", "n1"]);
  });

  it("takes the id, props and text the command names", () => {
    const state = run(start(), {
      type: "insert",
      component: "Button",
      at: at("root", 4),
      id: "go",
      props: { disabled: true },
      text: "Go",
    });
    expect(get(state.doc, "go")).toMatchObject({ props: { disabled: true }, children: "Go" });
  });

  it("writes the placeholder in the command's language, else the document's", () => {
    const zhCommand = run(start(), {
      type: "insert",
      component: "Button",
      at: at("root", 0),
      locale: "zh",
    });
    expect(get(zhCommand.doc, "n1").children).toBe("按钮");
    const zhDocument = run(start("zh"), insert("Heading", at("root", 0)));
    expect(get(zhDocument.doc, "n1").children).toBe("标题");
    expect(get(run(start(), insert("Heading", at("root", 0))).doc, "n1").children).toBe("Heading");
  });

  it("makes one history step and clears what could be redone", () => {
    const first = run(start(), insert("Divider", at("root", 0)));
    const undone = run(first, { type: "undo" });
    expect(undone.future).toHaveLength(1);
    const again = run(undone, insert("Divider", at("root", 0)));
    expect(again.future).toHaveLength(0);
    expect(again.past).toHaveLength(1);
  });
});

describe("move", () => {
  it("moves a node to the slot named before it is taken out", () => {
    const state = run(start(), { type: "move", id: "title", at: at("root", 3) });
    expect(order(state.doc)).toEqual(["detail", "updates", "title", "save"]);
    expect(state.selected).toBe("title");
  });

  it("moves a node earlier", () => {
    const state = run(start(), { type: "move", id: "save", at: at("root", 0) });
    expect(order(state.doc)[0]).toBe("save");
  });

  it("moves a node into another container", () => {
    const state = run(start(), insert("Stack", at("root", 0), "box"), {
      type: "move",
      id: "save",
      at: at("box", 0),
    });
    expect(order(state.doc, "box")).toEqual(["save"]);
    expect(parentOf(state.doc, "save")?.id).toBe("box");
  });

  it("changes nothing for a move to where the node is", () => {
    const state = start();
    expect(run(state, { type: "move", id: "detail", at: at("root", 1) })).toBe(state);
    expect(run(state, { type: "move", id: "detail", at: at("root", 2) })).toBe(state);
  });
});

describe("remove", () => {
  it("removes the node and everything under it, then selects the parent", () => {
    const state = run(
      start(),
      insert("Stack", at("root", 0), "box"),
      insert("Divider", at("box", 0), "inside"),
      { type: "remove", id: "box" },
    );
    expect(state.doc.nodes.some((node) => node.id === "box" || node.id === "inside")).toBe(false);
    expect(state.selected).toBe("root");
  });
});

describe("text", () => {
  it("replaces the text of a node", () => {
    const state = run(start(), { type: "text", id: "title", value: "Hello" });
    expect(get(state.doc, "title").children).toBe("Hello");
    expect(state.past).toHaveLength(1);
  });

  it("changes nothing when the text is the same", () => {
    const state = start();
    expect(run(state, { type: "text", id: "title", value: "Weekly digest" })).toBe(state);
  });

  it("refuses a node that has child nodes, and a child node under a node that holds text", () => {
    let state = run(start(), {
      type: "insert",
      component: "Text",
      at: at("root", 0),
      id: "t",
      text: "",
    });
    state = run(state, insert("Badge", at("t", 0), "b"));
    expect(get(state.doc, "t").children).toEqual(["b"]);
    expect(refuse(state.doc, { type: "text", id: "t", value: "x" })?.message).toMatch(
      /child nodes/,
    );
    expect(refuse(state.doc, insert("Badge", at("detail", 0)))?.message).toMatch(/holds text/);
  });
});

describe("prop", () => {
  it("sets a prop and removes it when the value is left out", () => {
    const set = run(start(), { type: "prop", id: "detail", key: "size", value: "lg" });
    expect(get(set.doc, "detail").props).toMatchObject({ size: "lg", color: "muted" });
    const cleared = run(set, { type: "prop", id: "detail", key: "size" });
    expect(get(cleared.doc, "detail").props).toEqual({ color: "muted" });
  });

  it("changes nothing when the value is the same", () => {
    const state = start();
    expect(run(state, { type: "prop", id: "detail", key: "color", value: "muted" })).toBe(state);
    expect(run(state, { type: "prop", id: "detail", key: "size" })).toBe(state);
  });

  it("throws, leaving the state, when the value is not of the field's type", () => {
    const state = start();
    expect(() => edit(state, { type: "prop", id: "detail", key: "size", value: "huge" })).toThrow();
    expect(state.doc.nodes).toHaveLength(5);
  });
});

describe("select", () => {
  it("selects a node without a history step", () => {
    const state = run(start(), { type: "select", id: "save" });
    expect(state.selected).toBe("save");
    expect(state.past).toHaveLength(0);
  });

  it("ignores an id that is not a node", () => {
    const state = start();
    expect(run(state, { type: "select", id: "ghost" })).toBe(state);
  });
});

describe("load", () => {
  it("replaces the document, selects its root and keeps history", () => {
    const state = run(start(), { type: "load", doc: createDocument("zh", "blank") });
    expect(state.doc.nodes).toHaveLength(1);
    expect(state.selected).toBe("root");
    expect(state.past).toHaveLength(1);
    expect(run(state, { type: "undo" }).doc.nodes).toHaveLength(5);
  });

  it("throws for a document that is not valid", () => {
    expect(() =>
      edit(start(), { type: "load", doc: { ...createDocument(), root: "ghost" } }),
    ).toThrow();
  });
});

describe("undo and redo", () => {
  it("steps back and forth through the document and the selection", () => {
    const edited = run(start(), insert("Divider", at("root", 0)));
    const back = run(edited, { type: "undo" });
    expect(back.doc).toEqual(createDocument());
    expect(back.selected).toBe("root");
    const forward = run(back, { type: "redo" });
    expect(forward.doc).toEqual(edited.doc);
    expect(forward.selected).toBe("n1");
  });

  it("changes nothing when there is nothing to step to", () => {
    const state = start();
    expect(run(state, { type: "undo" })).toBe(state);
    expect(run(state, { type: "redo" })).toBe(state);
  });

  it("keeps the last 80 steps", () => {
    let state = start();
    for (let index = 1; index <= 100; index++)
      state = run(state, { type: "text", id: "title", value: `t${index}` });
    expect(state.past).toHaveLength(80);
    for (let index = 0; index < 80; index++) state = run(state, { type: "undo" });
    expect(get(state.doc, "title").children).toBe("t20");
    expect(state.past).toHaveLength(0);
  });
});

describe("slots", () => {
  const withAlert = () =>
    run(start(), insert("Alert", at("root", 0), "note"), insert("Button", at("note", 0), "undo"));

  it("puts a Button inserted into an Alert in its `action` slot", () => {
    expect(get(withAlert().doc, "undo").slot).toBe("action");
  });

  it("clears the slot when the node moves out, and sets it when it moves in", () => {
    const out = run(withAlert(), { type: "move", id: "undo", at: at("root", 0) });
    expect(get(out.doc, "undo").slot).toBeUndefined();
    const back = run(out, { type: "move", id: "undo", at: at("note", 0) });
    expect(get(back.doc, "undo").slot).toBe("action");
  });

  it("gives an ordinary child of an Alert no slot", () => {
    const state = run(withAlert(), insert("Text", at("note", 0), "words"));
    expect(get(state.doc, "words").slot).toBeUndefined();
  });
});

describe("subtree and graft", () => {
  const nested = () =>
    run(
      start(),
      insert("Stack", at("root", 0), "box"),
      insert("Heading", at("box", 0), "h"),
      insert("Alert", at("box", 1), "note"),
      insert("Button", at("note", 0), "act"),
    );

  it("takes a node and everything under it, depth first, as copies", () => {
    const { doc } = nested();
    const copy = subtree(doc, "box");
    expect(copy.map((node) => node.id)).toEqual(["box", "h", "note", "act"]);
    (copy[1] as DesignNode).children = "changed";
    expect(get(doc, "h").children).toBe("Heading");
  });

  it("duplicates a subtree with fresh ids that its own children follow", () => {
    const { doc } = nested();
    const state = run(openEditor(doc), {
      type: "graft",
      at: at("root", 5),
      root: "box",
      nodes: subtree(doc, "box"),
    });
    expect(order(state.doc).at(-1)).toBe("box-2");
    expect(order(state.doc, "box-2")).toEqual(["h-2", "note-2"]);
    expect(get(state.doc, "act-2").slot).toBe("action");
    expect(state.selected).toBe("box-2");
    expect(new Set(state.doc.nodes.map((node) => node.id)).size).toBe(state.doc.nodes.length);
  });

  it("keeps ids the document does not have", () => {
    const state = run(start(), {
      type: "graft",
      at: at("root", 0),
      root: "fresh",
      nodes: [{ id: "fresh", component: "Divider" }],
    });
    expect(order(state.doc)[0]).toBe("fresh");
  });

  it("sets the slot of a grafted node that a slot holds", () => {
    const { doc } = nested();
    const state = run(openEditor(doc), {
      type: "graft",
      at: at("note", 1),
      root: "b",
      nodes: [{ id: "b", component: "Button", children: "Again" }],
    });
    expect(get(state.doc, "b").slot).toBe("action");
  });
});

describe("refuse", () => {
  const doc = run(
    start(),
    insert("Stack", at("root", 0), "box"),
    insert("Divider", at("box", 0), "rule"),
  ).doc;
  const refused = (command: Command) => {
    const issue = refuse(doc, command);
    if (!issue) throw new Error("Not refused");
    return issue;
  };

  it("gives a structured issue for every refusal", () => {
    const issue = refused({ type: "remove", id: "root" });
    expect(issue).toMatchObject({ code: "invalid-command", path: "id", severity: "error" });
    expect(issue.message).toBeTruthy();
    expect(issue.hint).toBeTruthy();
  });

  it("refuses a parent that is not a node", () => {
    expect(refused(insert("Divider", at("ghost", 0)))).toMatchObject({ path: "at.parent" });
  });

  it("refuses a parent that holds no child nodes, listing the containers", () => {
    const issue = refused(insert("Divider", at("save", 0)));
    expect(issue.path).toBe("at.parent");
    expect(issue.allowed).toEqual(components.filter(isContainer));
  });

  it("refuses a parent that holds text", () => {
    expect(refused(insert("Badge", at("detail", 0))).message).toMatch(/holds text/);
  });

  it.each([-1, 3, 1.5, Number.NaN])("refuses the index %s", (index) => {
    expect(refused(insert("Divider", at("box", index)))).toMatchObject({ path: "at.index" });
  });

  it("refuses a parent that does not take the component, listing what it takes", () => {
    const issue = refused(insert("Tabs.trigger", at("box", 0)));
    expect(issue.path).toBe("at.parent");
    expect(issue.allowed).toContain("Heading");
    expect(issue.allowed).not.toContain("Tabs.trigger");
  });

  it("refuses an id that is invalid or already used", () => {
    expect(refused(insert("Divider", at("box", 0), "1bad")).path).toBe("id");
    expect(refused(insert("Divider", at("box", 0), "title")).message).toMatch(/already/);
  });

  it("refuses text for a component that holds none", () => {
    const issue = refused({ type: "insert", component: "Switch", at: at("box", 0), text: "x" });
    expect(issue.path).toBe("text");
  });

  it("refuses a component outside the catalog, listing the catalog", () => {
    const issue = refused({ type: "insert", component: "Nope" as Component, at: at("box", 0) });
    expect(issue).toMatchObject({ path: "component", allowed: components });
  });

  it("refuses a node that does not exist", () => {
    for (const type of ["move", "remove", "text", "prop"] as const) {
      const command = { type, id: "ghost", at: at("root", 0), value: "", key: "x" } as Command;
      expect(refused(command).path, type).toBe("id");
    }
  });

  it("refuses to move the root, and a node into itself or what is under it", () => {
    expect(refused({ type: "move", id: "root", at: at("box", 0) }).path).toBe("id");
    expect(refused({ type: "move", id: "box", at: at("box", 0) }).message).toMatch(/inside/);
    const deeper = run(openEditor(doc), insert("Stack", at("box", 1), "inner")).doc;
    expect(refuse(deeper, { type: "move", id: "box", at: at("inner", 0) })?.path).toBe("at.parent");
  });

  it("refuses to remove the root", () => {
    expect(refused({ type: "remove", id: "root" }).message).toMatch(/root/);
  });

  it("refuses text for a node that holds none, listing those that do", () => {
    const issue = refused({ type: "text", id: "box", value: "x" });
    expect(issue.allowed).toEqual(components.filter(holdsText));
  });

  it("refuses a prop the component has no field for, listing its fields", () => {
    const issue = refused({ type: "prop", id: "title", key: "nope", value: 1 });
    expect(issue.path).toBe("key");
    expect(issue.allowed).toEqual(catalog.Heading.fields.map((field) => field.key));
  });

  it("does not refuse what only needs the editor's state", () => {
    expect(refuse(doc, { type: "undo" })).toBeUndefined();
    expect(refuse(doc, { type: "redo" })).toBeUndefined();
    expect(refuse(doc, { type: "load", doc })).toBeUndefined();
    expect(refuse(doc, { type: "select", id: "box" })).toBeUndefined();
    expect(refuse(doc, insert("Divider", at("box", 0)))).toBeUndefined();
  });

  describe("graft", () => {
    const graft = (nodes: DesignNode[], root = "g") =>
      refuse(doc, { type: "graft", at: at("box", 0), root, nodes });

    it("refuses an invalid or repeated id", () => {
      expect(graft([{ id: "9", component: "Divider" }], "9")?.path).toBe("nodes.0.id");
      const twice = [
        { id: "g", component: "Divider" },
        { id: "g", component: "Divider" },
      ] as DesignNode[];
      expect(graft(twice)?.message).toMatch(/twice/);
    });

    it("refuses a component outside the catalog", () => {
      const issue = graft([{ id: "g", component: "Nope" as Component }]);
      expect(issue?.path).toBe("nodes.0.component");
      expect(issue?.allowed).toEqual(components);
    });

    it("refuses a root that is not one of the nodes", () => {
      expect(graft([{ id: "a", component: "Divider" }])?.path).toBe("root");
    });

    it("refuses a child that is not listed, a node under two parents and a stray node", () => {
      const nodes = (list: DesignNode[]) => list;
      expect(graft(nodes([{ id: "g", component: "Stack", children: ["x"] }]))?.message).toMatch(
        /not one of/,
      );
      expect(
        graft(
          nodes([
            { id: "g", component: "Stack", children: ["a", "b"] },
            { id: "a", component: "Stack", children: ["b"] },
            { id: "b", component: "Divider" },
          ]),
        )?.message,
      ).toMatch(/two parents/);
      expect(
        graft(
          nodes([
            { id: "g", component: "Divider" },
            { id: "s", component: "Divider" },
          ]),
        )?.message,
      ).toMatch(/not under/);
    });

    it("refuses a top node its parent does not take", () => {
      const issue = graft([{ id: "g", component: "Tabs.trigger", children: "x" }]);
      expect(issue?.path).toBe("at.parent");
    });
  });
});

describe("starter", () => {
  const owners = components.filter(
    (name) =>
      !catalog[name].part &&
      components.some((part) => catalog[part].owner === name && catalog[part].part),
  );

  it("is a single insert for a component with no parts", () => {
    expect(starter(createDocument(), "Button", at("root", 0))).toEqual([
      { type: "insert", component: "Button", at: at("root", 0), id: "n1" },
    ]);
  });

  it("passes the language on to each insert", () => {
    const commands = starter(createDocument(), "Tabs", at("root", 0), "zh");
    expect(commands.every((command) => command.type === "insert" && command.locale === "zh")).toBe(
      true,
    );
  });

  it("makes ids the document does not have", () => {
    const commands = starter(start().doc, "Tabs", at("root", 0));
    const ids = commands.map((command) => (command.type === "insert" ? command.id : undefined));
    expect(new Set(ids).size).toBe(ids.length);
    const taken = run(start(), insert("Divider", at("root", 0))).doc;
    expect(starter(taken, "Button", at("root", 0))[0]).toMatchObject({ id: "n2" });
  });

  it("has components with parts to cover", () => {
    expect(owners).toEqual(
      expect.arrayContaining(["Tabs", "Select", "Accordion", "Card", "Stepper"]),
    );
  });

  /** Where the palette can add `name`: the root, or a node it must sit in, started first. */
  function placeFor(name: Component): { state: Editor; where: { parent: string; index: number } } {
    let state = start();
    const holder = catalog[name].parent;
    if (holder === undefined) return { state, where: at("root", 0) };
    for (const command of starter(state.doc, catalog[holder].owner as Component, at("root", 0)))
      state = edit(state, command);
    const node = state.doc.nodes.find((item) => item.component === holder) as DesignNode;
    return { state, where: at(node.id, childrenOf(node).length) };
  }

  it("offers a component that works only inside another only there", () => {
    const only = components.filter((name) => !catalog[name].part && catalog[name].parent);
    expect(only).toEqual(["SidebarSubMenu"]);
    for (const name of only) {
      const blank = start().doc;
      expect(canPlace(blank, at("root", 0), undefined, name)).toBe(false);
      expect(refuse(blank, insert(name, at("root", 0)))?.message).toMatch(/does not hold/);
      const { state, where } = placeFor(name);
      expect(canPlace(state.doc, where, undefined, name)).toBe(true);
      expect(state.doc.nodes.find((node) => node.id === where.parent)?.component).toBe(
        catalog[name].parent,
      );
    }
  });

  it.each(owners)("%s: a batch that applies and leaves a valid document", (owner) => {
    const placed = placeFor(owner);
    let state = placed.state;
    const where = placed.where;
    const before = new Set(state.doc.nodes.map((node) => node.id));
    const commands = starter(state.doc, owner, where);
    expect(commands.length).toBeGreaterThan(1);
    for (const command of commands) {
      expect(refuse(state.doc, command), JSON.stringify(command)).toBeUndefined();
      state = edit(state, command);
    }
    expect(checkDocument(state.doc).issues).toEqual([]);
    // Each command adds one node, a graft also what that node must hold; one of each part.
    const added = commands.flatMap((command) =>
      command.type === "insert"
        ? [command.id]
        : command.type === "graft"
          ? command.nodes.map((node) => node.id)
          : [],
    );
    expect(state.doc.nodes.filter((node) => added.includes(node.id))).toHaveLength(added.length);
    const parts = state.doc.nodes.filter(
      (node) => !before.has(node.id) && catalog[node.component].owner === owner,
    );
    expect(new Set(parts.map((node) => node.component)).size).toBe(parts.length);
  });

  it("gives a Tabs trigger and its panel the same value", () => {
    let state = start();
    for (const command of starter(state.doc, "Tabs", at("root", 0))) state = edit(state, command);
    const trigger = state.doc.nodes.find((node) => node.component === "Tabs.trigger");
    const panel = state.doc.nodes.find((node) => node.component === "Tabs.content");
    expect(trigger?.props?.value).toBeTruthy();
    expect(trigger?.props?.value).toBe(panel?.props?.value);
  });

  it("puts each part where it sits: a trigger in the list, the list in Tabs", () => {
    let state = start();
    for (const command of starter(state.doc, "Tabs", at("root", 0))) state = edit(state, command);
    const trigger = state.doc.nodes.find((node) => node.component === "Tabs.trigger") as DesignNode;
    expect(parentOf(state.doc, trigger.id)?.component).toBe("Tabs.list");
    const list = parentOf(state.doc, trigger.id) as DesignNode;
    expect(parentOf(state.doc, list.id)?.component).toBe("Tabs");
  });

  it("leaves out a part that only regroups parts placed elsewhere: no empty Menu.group", () => {
    let state = start();
    for (const command of starter(state.doc, "Menu", at("root", 0))) state = edit(state, command);
    const added = state.doc.nodes.filter((node) => catalog[node.component].owner === "Menu");
    expect(added.map((node) => node.component)).not.toContain("Menu.group");
    const content = added.find((node) => node.component === "Menu.content") as DesignNode;
    expect(childrenOf(content).map((id) => get(state.doc, id).component)).toEqual([
      "Menu.item",
      "Menu.separator",
      "Menu.label",
    ]);
    expect(checkDocument(state.doc).issues).toEqual([]);
    // A group is still the person's to add, and takes the items moved into it.
    expect(canPlace(state.doc, at(content.id, 0), undefined, "Menu.group")).toBe(true);
  });

  it("still starts a part that holds itself: a tree's and a task list's item", () => {
    for (const owner of ["TreeView", "TaskList"] as const) {
      const names = starter(start().doc, owner, at("root", 0)).map((command) =>
        command.type === "insert" ? command.component : command.type,
      );
      expect(names).toContain(`${owner}.item`);
    }
  });
});

describe("stepLayer", () => {
  const nested = () =>
    run(
      start(),
      insert("Stack", at("root", 4), "box"),
      insert("Stack", at("box", 0), "inner"),
      insert("Divider", at("root", 5), "tail"),
    );

  it("selects the previous and next sibling, the parent and the first child", () => {
    const state = run(nested(), { type: "select", id: "detail" });
    expect(stepLayer(state, "previous", false)).toEqual({ type: "select", id: "title" });
    expect(stepLayer(state, "next", false)).toEqual({ type: "select", id: "updates" });
    expect(stepLayer(state, "parent", false)).toEqual({ type: "select", id: "root" });
    const box = run(state, { type: "select", id: "box" });
    expect(stepLayer(box, "child", false)).toEqual({ type: "select", id: "inner" });
  });

  it("selects nothing past the ends", () => {
    const first = run(nested(), { type: "select", id: "title" });
    expect(stepLayer(first, "previous", false)).toBeUndefined();
    expect(stepLayer(first, "child", false)).toBeUndefined();
    expect(stepLayer({ ...first, selected: "root" }, "parent", false)).toBeUndefined();
  });

  it("moves a node one place earlier or later, in the slots before it is taken out", () => {
    const state = run(nested(), { type: "select", id: "detail" });
    expect(stepLayer(state, "previous", true)).toEqual({
      type: "move",
      id: "detail",
      at: at("root", 0),
    });
    expect(stepLayer(state, "next", true)).toEqual({
      type: "move",
      id: "detail",
      at: at("root", 3),
    });
  });

  it("moves a node out of its parent, after it", () => {
    const state = run(nested(), { type: "select", id: "inner" });
    expect(stepLayer(state, "parent", true)).toEqual({
      type: "move",
      id: "inner",
      at: at("root", 5),
    });
  });

  it("moves a node into the container before it, as its last child", () => {
    const state = run(nested(), { type: "select", id: "tail" });
    expect(stepLayer(state, "child", true)).toEqual({ type: "move", id: "tail", at: at("box", 1) });
  });

  it("moves nothing where the move would be refused", () => {
    const state = run(nested(), { type: "select", id: "title" });
    expect(stepLayer(state, "previous", true)).toBeUndefined();
    expect(stepLayer(state, "child", true)).toBeUndefined();
    expect(stepLayer({ ...state, selected: "root" }, "next", true)).toBeUndefined();
    expect(stepLayer({ ...state, selected: "detail" }, "parent", true)).toBeUndefined();
  });
});

describe("canPlace", () => {
  it("says whether a node or a component may go to a destination", () => {
    const { doc } = start();
    expect(canPlace(doc, at("root", 0), undefined, "Divider")).toBe(true);
    expect(canPlace(doc, at("save", 0), undefined, "Divider")).toBe(false);
    expect(canPlace(doc, at("root", 0), "save")).toBe(true);
    expect(canPlace(doc, at("root", 3), "save")).toBe(false);
  });
});

describe("a part that holds one node, and a part that is required", () => {
  /** A Dialog from its starter: ids by component. */
  function dialog() {
    let state = start();
    for (const command of starter(state.doc, "Dialog", at("root", 0))) state = edit(state, command);
    const id = (component: Component) =>
      state.doc.nodes.find((node) => node.component === component)?.id as string;
    return { state, id };
  }

  it("starts an overlay with its trigger's Button and its content's title, each once", () => {
    const commands = starter(start().doc, "Dialog", at("root", 0));
    expect(commands[0]).toMatchObject({ type: "insert", component: "Dialog" });
    const grafts = commands.filter((command) => command.type === "graft");
    expect(grafts.map((graft) => graft.nodes.map((node) => node.component))).toEqual([
      ["Dialog.trigger", "Button"],
      ["Dialog.content", "Dialog.title"],
    ]);
    const { state } = dialog();
    const titles = state.doc.nodes.filter((node) => node.component === "Dialog.title");
    expect(titles).toHaveLength(1);
    expect(parentOf(state.doc, titles[0]?.id as string)?.component).toBe("Dialog.content");
    expect(checkDocument(state.doc).issues).toEqual([]);
  });

  it("refuses a second node in a part that holds one, saying what it holds and accepts", () => {
    const { state, id } = dialog();
    const issue = refuse(state.doc, insert("Button", at(id("Dialog.trigger"), 1)));
    expect(issue).toMatchObject({ path: "at.parent", nodeId: id("Dialog.trigger") });
    expect(issue?.message).toContain("holds exactly one node");
    expect(issue?.allowed).toEqual(["Button"]);
    const moved = run(state, insert("Button", at("root", 0), "other"));
    expect(canPlace(moved.doc, at(id("Dialog.trigger"), 0), "other")).toBe(false);
    // Its own node may move within it.
    expect(
      refuse(state.doc, { type: "move", id: id("Button"), at: at(id("Dialog.trigger"), 0) }),
    ).toBeUndefined();
  });

  it("refuses to take away the one node a part holds, or a part its parent requires", () => {
    const { state, id } = dialog();
    const button = refuse(state.doc, { type: "remove", id: id("Button") });
    expect(button?.message).toContain("holds exactly one node");
    const title = refuse(state.doc, { type: "remove", id: id("Dialog.title") });
    expect(title?.message).toContain("needs a Dialog.title");
    const away = { type: "move", id: id("Dialog.title"), at: at("root", 0) } as const;
    expect(refuse(state.doc, away)).toBeDefined();
    // The part itself goes, with what it holds.
    const gone = run(state, { type: "remove", id: id("Dialog.trigger") });
    expect(
      gone.doc.nodes.some((node) => node.component === "Button" && node.id === id("Button")),
    ).toBe(false);
    expect(checkDocument(gone.doc).issues).toEqual([]);
  });

  it("allows a second title once there are two", () => {
    const { state, id } = dialog();
    const two = run(state, insert("Dialog.title", at(id("Dialog.content"), 1), "second"));
    expect(refuse(two.doc, { type: "remove", id: id("Dialog.title") })).toBeUndefined();
  });

  it("gives a content named by its label a label of its own", () => {
    expect(makeNode("c", "Drawer.content", "en").props?.label).toBe("content");
    expect(makeNode("c", "Dialog.trigger", "en").children).toEqual([]);
  });
});

describe("wrap and unwrap", () => {
  const wrap = (ids: string[], layout: "row" | "column" | "grid", extra: object = {}) =>
    ({ type: "wrap", ids, layout, ...extra }) as Command;

  it("wraps siblings, in document order, where the first of them was, and selects the container", () => {
    const state = run(start(), wrap(["save", "title"], "row"));
    expect(order(state.doc)).toEqual(["n1", "detail", "updates"]);
    expect(get(state.doc, "n1")).toMatchObject({
      component: "Stack",
      props: { direction: "row", gap: 4 },
      children: ["title", "save"],
    });
    expect(state.selected).toBe("n1");
    expect(checkDocument(state.doc).issues).toEqual([]);
  });

  it("wraps in a column or a grid, with as many columns as nodes unless told", () => {
    const column = run(start(), wrap(["detail"], "column", { id: "col" }));
    expect(get(column.doc, "col").props).toEqual({ direction: "column", gap: 4 });
    expect(order(column.doc)).toEqual(["title", "col", "updates", "save"]);
    const grid = run(start(), wrap(["detail", "updates", "save"], "grid"));
    expect(get(grid.doc, "n1")).toMatchObject({ component: "Grid", props: { columns: 3 } });
    const two = run(start(), wrap(["detail"], "grid", { columns: 4 }));
    expect(get(two.doc, "n1").props).toMatchObject({ columns: 4 });
  });

  it("unwraps: the children take the container's place, in order, and it goes", () => {
    const wrapped = run(start(), wrap(["detail", "updates"], "row"));
    const state = run(wrapped, { type: "unwrap", id: "n1" });
    expect(order(state.doc)).toEqual(["title", "detail", "updates", "save"]);
    expect(state.doc.nodes.some((node) => node.id === "n1")).toBe(false);
    expect(state.selected).toBe("detail");
  });

  it("takes one step of the history each, undone and redone", () => {
    const wrapped = run(start(), wrap(["title", "detail"], "column"));
    const back = run(wrapped, { type: "undo" });
    expect(back.doc).toEqual(start().doc);
    expect(run(back, { type: "redo" }).doc).toEqual(wrapped.doc);
    const unwrapped = run(wrapped, { type: "unwrap", id: "n1" });
    expect(unwrapped.past).toHaveLength(2);
    expect(run(unwrapped, { type: "undo" }).doc).toEqual(wrapped.doc);
  });

  it("refuses nodes that are not siblings, the root, unknown or repeated ids", () => {
    const nested = run(start(), wrap(["detail"], "row"));
    expect(refuse(nested.doc, wrap(["title", "detail"], "row"))).toMatchObject({
      path: "ids.1",
      nodeId: "detail",
    });
    expect(refuse(start().doc, wrap(["root"], "row"))?.message).toContain("root");
    expect(refuse(start().doc, wrap(["nope"], "row"))).toMatchObject({ path: "ids.0" });
    expect(refuse(start().doc, wrap(["title", "title"], "row"))?.message).toContain("twice");
    expect(refuse(start().doc, wrap([], "row"))).toMatchObject({ path: "ids" });
    expect(refuse(start().doc, wrap(["title"], "row", { columns: 2 }))).toMatchObject({
      path: "columns",
    });
    expect(refuse(start().doc, wrap(["title"], "row", { id: "save" }))).toMatchObject({
      path: "id",
    });
    // Refused means unchanged, with no history step.
    expect(run(start(), wrap(["root"], "row")).past).toHaveLength(0);
  });

  it("refuses when the parent does not hold the container, saying what it holds", () => {
    const { state, id } = (() => {
      let state = start();
      for (const command of starter(state.doc, "Tabs", at("root", 0))) state = edit(state, command);
      const find = (component: Component) =>
        state.doc.nodes.find((node) => node.component === component)?.id as string;
      return { state, id: find };
    })();
    const trigger = childrenOf(get(state.doc, id("Tabs.list")))[0] as string;
    const issue = refuse(state.doc, wrap([trigger], "row"));
    expect(issue).toMatchObject({ path: "layout", nodeId: id("Tabs.list") });
    expect(issue?.allowed).not.toContain("Stack");
  });

  it("refuses when the container does not hold one of the nodes", () => {
    const parent = components.find(
      (name) =>
        isContainer(name) &&
        takes(name, "Stack") &&
        components.some((child) => takes(name, child) && !takes("Stack", child)),
    );
    const child = components.find((name) => parent && takes(parent, name) && !takes("Stack", name));
    if (!parent || !child) return;
    const doc: Document = {
      ...createDocument("en", "blank"),
      nodes: [
        { id: "root", component: "Stack", children: ["p"] },
        { ...makeNode("p", parent, "en"), children: ["c"] },
        makeNode("c", child, "en"),
      ],
    };
    const issue = refuse(doc, wrap(["c"], "column"));
    expect(issue).toMatchObject({ path: "ids", nodeId: "c" });
  });

  it("refuses to wrap a part its parent requires, and to unwrap what the parent cannot hold", () => {
    let state = start();
    for (const command of starter(state.doc, "Dialog", at("root", 0))) state = edit(state, command);
    const title = state.doc.nodes.find((node) => node.component === "Dialog.title")?.id as string;
    expect(refuse(state.doc, wrap([title], "column"))).toBeDefined();
    expect(refuse(state.doc, { type: "unwrap", id: "root" })?.message).toContain("root");
    expect(refuse(state.doc, { type: "unwrap", id: "title" })?.message).toContain(
      "holds no child nodes",
    );
    // A Stack in a part that does not hold what the Stack holds.
    const host = components.find(
      (name) =>
        isContainer(name) &&
        takes(name, "Stack") &&
        components.some((child) => takes("Stack", child) && !takes(name, child)),
    );
    const child = components.find((name) => host && takes("Stack", name) && !takes(host, name));
    if (!host || !child) return;
    const doc: Document = {
      ...createDocument("en", "blank"),
      nodes: [
        { id: "root", component: "Stack", children: ["h"] },
        { ...makeNode("h", host, "en"), children: ["s"] },
        { id: "s", component: "Stack", children: ["c"] },
        makeNode("c", child, "en"),
      ],
    };
    expect(refuse(doc, { type: "unwrap", id: "s" })).toMatchObject({ nodeId: "c" });
  });
});
