import { describe, expect, it } from "vitest";
import { components, notInCatalog, rules } from "../catalog.js";
import { createDocument, type Document, importJson, ROW_LIMITS, revisionOf } from "../document.js";
import { type Editor, openEditor } from "../editor.js";
import {
  type Applied,
  apply,
  COMMANDS,
  describe as describeCatalog,
  diff,
  inspect,
  type Refused,
} from "../protocol.js";

const start = () => openEditor(createDocument());
const at = (parent: string, index: number) => ({ parent, index });
const insert = (
  component: string,
  where: { parent: string; index: number },
  id: string,
  more = {},
) => ({
  type: "insert",
  component,
  at: where,
  id,
  ...more,
});
function applied(state: Editor, commands: unknown[], base?: string): Applied {
  const result = apply(state, commands, base);
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result;
}
function refused(state: Editor, commands: unknown[], base?: string): Refused {
  const result = apply(state, commands, base);
  if (result.ok) throw new Error("Applied");
  return result;
}
const ids = (doc: Document) => doc.nodes.map((node) => node.id);

describe("apply", () => {
  it("applies a batch and says what changed, with the new revision", () => {
    const state = start();
    const result = applied(state, [insert("Divider", at("root", 0), "rule")]);
    expect(result.revision).toBe(revisionOf(result.editor.doc));
    expect(result.revision).not.toBe(revisionOf(state.doc));
    expect(result.changes).toEqual([
      { type: "added", id: "rule", component: "Divider", parent: "root", index: 0 },
    ]);
  });

  it("is all or nothing, naming the command that failed", () => {
    const state = start();
    const result = refused(state, [
      insert("Divider", at("root", 0), "rule"),
      { type: "remove", id: "root" },
      insert("Divider", at("root", 0), "other"),
    ]);
    expect(result.revision).toBe(revisionOf(state.doc));
    expect(result.issues).toHaveLength(1);
    expect(result.issues[0]).toMatchObject({
      command: 1,
      path: "commands.1.id",
      code: "invalid-command",
    });
  });

  it("sees what earlier commands of the batch made", () => {
    const result = applied(start(), [
      insert("Stack", at("root", 0), "box"),
      insert("Divider", at("box", 0), "rule"),
    ]);
    expect(ids(result.editor.doc)).toContain("rule");
  });

  it("takes one history step for the whole batch", () => {
    const state = start();
    const result = applied(state, [
      insert("Divider", at("root", 0), "a"),
      insert("Divider", at("root", 0), "b"),
      { type: "text", id: "title", value: "Changed" },
    ]);
    expect(result.editor.past).toHaveLength(1);
    expect(result.editor.future).toHaveLength(0);
    const back = applied(result.editor, [{ type: "undo" }]);
    expect(back.editor.doc).toEqual(state.doc);
  });

  it("takes no step for a batch that changes nothing", () => {
    const result = applied(start(), [{ type: "text", id: "title", value: "Weekly digest" }]);
    expect(result.editor.past).toHaveLength(0);
    expect(result.changes).toEqual([]);
  });

  it("refuses a stale base with the current revision", () => {
    const state = start();
    const result = refused(state, [insert("Divider", at("root", 0), "a")], "0000000000000000");
    expect(result.revision).toBe(revisionOf(state.doc));
    expect(result.issues[0]).toMatchObject({ code: "stale-revision", path: "base" });
    expect(result.issues[0]?.message).toContain(result.revision);
  });

  it("applies when the base is the current revision", () => {
    const state = start();
    expect(apply(state, [insert("Divider", at("root", 0), "a")], revisionOf(state.doc)).ok).toBe(
      true,
    );
  });

  it("undoes and redoes a step, alone", () => {
    const first = applied(start(), [insert("Divider", at("root", 0), "a")]);
    const undone = applied(first.editor, [{ type: "undo" }]);
    expect(ids(undone.editor.doc)).not.toContain("a");
    expect(undone.changes).toEqual([{ type: "removed", id: "a", component: "Divider" }]);
    const redone = applied(undone.editor, [{ type: "redo" }]);
    expect(redone.revision).toBe(first.revision);
  });

  it.each([
    [[{ type: "undo" }, { type: "select", id: "title" }], 0],
    [[{ type: "select", id: "title" }, { type: "redo" }], 1],
  ])("refuses undo or redo inside a batch: %j", (commands, index) => {
    const result = refused(start(), commands);
    expect(result.issues[0]).toMatchObject({ command: index, path: `commands.${index}.type` });
  });

  it("refuses a command whose result is not a valid document, with the document's path", () => {
    const state = start();
    const result = refused(state, [{ type: "prop", id: "detail", key: "size", value: "huge" }]);
    expect(result.issues[0]?.command).toBe(0);
    expect(result.issues[0]?.path).toContain("detail");
    expect(result.revision).toBe(revisionOf(state.doc));
  });

  it("applies an empty batch as no change", () => {
    const result = applied(start(), []);
    expect(result.changes).toEqual([]);
    expect(result.editor.past).toHaveLength(0);
  });
});

describe("selection", () => {
  const selecting = (id: string) => applied(start(), [{ type: "select", id }]).editor;

  it("keeps the person's selection through a batch", () => {
    const result = applied(selecting("detail"), [insert("Divider", at("root", 0), "rule")]);
    expect(result.editor.selected).toBe("detail");
  });

  it("moves it when the batch selects", () => {
    const result = applied(selecting("detail"), [
      insert("Divider", at("root", 0), "rule"),
      { type: "select", id: "rule" },
    ]);
    expect(result.editor.selected).toBe("rule");
  });

  it("falls back to the root when the batch removes the selected node", () => {
    const result = applied(selecting("detail"), [{ type: "remove", id: "detail" }]);
    expect(result.editor.selected).toBe("root");
  });

  it("falls back when the batch selects a node it then removes", () => {
    const result = applied(selecting("detail"), [
      { type: "select", id: "save" },
      { type: "remove", id: "save" },
    ]);
    expect(result.editor.selected).toBe("detail");
  });

  it("selects without a history step", () => {
    const state = selecting("save");
    expect(state.selected).toBe("save");
    expect(state.past).toHaveLength(0);
  });
});

describe("diff", () => {
  const before = createDocument();
  const after = (...commands: unknown[]) => applied(openEditor(before), commands).editor.doc;
  const withAlert = after(
    insert("Alert", at("root", 0), "note"),
    insert("Button", at("note", 0), "act"),
  );

  it("is empty for the same document", () => {
    expect(diff(before, before)).toEqual([]);
    expect(diff(before, structuredClone(before))).toEqual([]);
  });

  it("reports an added node with its parent and index", () => {
    expect(diff(before, after(insert("Divider", at("root", 2), "rule")))).toEqual([
      { type: "added", id: "rule", component: "Divider", parent: "root", index: 2 },
    ]);
  });

  it("reports a removed node and the ones under it", () => {
    const gone = diff(
      withAlert,
      applied(openEditor(withAlert), [{ type: "remove", id: "note" }]).editor.doc,
    );
    expect(gone).toEqual([
      { type: "removed", id: "note", component: "Alert" },
      { type: "removed", id: "act", component: "Button" },
    ]);
  });

  it("reports a move once, not every sibling it passed", () => {
    const changes = diff(before, after({ type: "move", id: "save", at: at("root", 0) }));
    expect(changes).toEqual([
      { type: "moved", id: "save", parent: "root", index: 0, from: "root" },
    ]);
  });

  it("reports a move into a slot with the slot, and none for a move out and back", () => {
    const moved = applied(openEditor(withAlert), [
      { type: "move", id: "act", at: at("root", 0) },
      { type: "move", id: "act", at: at("note", 0) },
    ]).editor.doc;
    expect(diff(withAlert, moved)).toEqual([]);
    const out = applied(openEditor(withAlert), [{ type: "move", id: "act", at: at("root", 0) }])
      .editor.doc;
    const back = diff(out, withAlert);
    expect(back).toEqual([
      { type: "moved", id: "act", parent: "note", index: 0, from: "root", slot: "action" },
    ]);
  });

  it("reports a prop with its value before and after, and a prop that appears or goes", () => {
    const set = after({ type: "prop", id: "detail", key: "color", value: "primary" });
    expect(diff(before, set)).toEqual([
      { type: "prop", id: "detail", key: "color", before: "muted", after: "primary" },
    ]);
    const added = after({ type: "prop", id: "detail", key: "size", value: "lg" });
    expect(diff(before, added)).toEqual([{ type: "prop", id: "detail", key: "size", after: "lg" }]);
    const gone = after({ type: "prop", id: "detail", key: "color" });
    expect(diff(before, gone)).toEqual([
      { type: "prop", id: "detail", key: "color", before: "muted" },
    ]);
  });

  it("reports a text with its value before and after", () => {
    const changes = diff(before, after({ type: "text", id: "title", value: "Hello" }));
    expect(changes).toEqual([
      { type: "text", id: "title", before: "Weekly digest", after: "Hello" },
    ]);
  });

  it("reports a document's locale", () => {
    const zh = applied(openEditor(before), [{ type: "load", doc: createDocument("zh") }]);
    expect(zh.changes).toContainEqual({
      type: "document",
      key: "locale",
      before: "en",
      after: "zh",
    });
  });

  it("reports a node that became another component as replaced, the same node", () => {
    const next = structuredClone(before);
    const node = next.nodes.find((item) => item.id === "save");
    if (node) {
      node.component = "Badge";
    }
    expect(diff(before, next)).toEqual([
      { type: "replaced", id: "save", before: "Button", after: "Badge" },
    ]);
  });
});

describe("inspect", () => {
  const nested = applied(start(), [
    insert("Stack", at("root", 4), "box"),
    insert("Stack", at("box", 0), "inner"),
    insert("Divider", at("inner", 0), "rule"),
  ]).editor.doc;

  it("reads the whole document from the root by default", () => {
    const view = inspect(nested);
    expect(view.ok && view.nodes.map((node) => node.id)).toEqual([
      "root",
      "title",
      "detail",
      "updates",
      "save",
      "box",
      "inner",
      "rule",
    ]);
    expect(view.ok && view.cut).toEqual([]);
    expect(view.ok && view.revision).toBe(revisionOf(nested));
  });

  it("reads a node and what is under it, with its ancestors", () => {
    const view = inspect(nested, "inner");
    expect(view.ok && view.nodes.map((node) => node.id)).toEqual(["inner", "rule"]);
    expect(view.ok && view.path).toEqual([
      { id: "root", component: "Stack" },
      { id: "box", component: "Stack" },
    ]);
  });

  it("stops at the depth and names the nodes whose children it left out", () => {
    const view = inspect(nested, "root", 1);
    expect(view.ok && view.nodes.map((node) => node.id)).toEqual([
      "root",
      "title",
      "detail",
      "updates",
      "save",
      "box",
    ]);
    expect(view.ok && view.cut).toEqual(["box"]);
    const zero = inspect(nested, "root", 0);
    expect(zero.ok && zero.nodes.map((node) => node.id)).toEqual(["root"]);
    expect(zero.ok && zero.cut).toEqual(["root"]);
  });

  it("does not cut a node that has no children to leave out", () => {
    const view = inspect(nested, "rule", 0);
    expect(view.ok && view.cut).toEqual([]);
  });

  it("refuses an id that is not a node, with the current revision", () => {
    const view = inspect(nested, "ghost");
    expect(view.ok).toBe(false);
    if (!view.ok) {
      expect(view.revision).toBe(revisionOf(nested));
      expect(view.issues[0]?.path).toBe("id");
    }
  });
});

describe("describe", () => {
  it("describes the named components only, without the left-out ones", () => {
    const result = describeCatalog(["Alert", "Tabs.trigger"]);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(Object.keys(result.components)).toEqual(["Alert", "Tabs.trigger"]);
    expect(result.components.Alert?.slots).toEqual({ action: ["Button"] });
    expect(result.components["Tabs.trigger"]?.parent).toBe("Tabs.list");
    expect("notInCatalog" in result).toBe(false);
  });

  it("describes every component and says which it leaves out, when asked for all", () => {
    const result = describeCatalog();
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(Object.keys(result.components)).toEqual(components);
    expect((result as { notInCatalog?: unknown }).notInCatalog).toEqual(notInCatalog);
  });

  it("gives a component's fields, its state field and what it accepts", () => {
    const result = describeCatalog(["Switch"]);
    if (!result.ok) throw new Error("Refused");
    expect(result.components.Switch?.state).toBe("checked");
    expect(result.components.Switch?.fields.some((field) => field.key === "label")).toBe(true);
  });

  it("gives an opt-in component's risk once, on the component, and a part's rule and requirements", () => {
    const result = describeCatalog(["Dialog", "Dialog.trigger", "Dialog.content", "Alert"]);
    if (!result.ok) throw new Error("Refused");
    expect(result.components.Dialog?.optIn).toMatch(/overlay/);
    expect(result.components["Dialog.trigger"]).not.toHaveProperty("optIn");
    expect(result.components["Dialog.trigger"]?.children).toBe("node");
    expect(result.components["Dialog.content"]?.requires).toEqual(["Dialog.title"]);
    expect(result.components.Alert).not.toHaveProperty("optIn");
  });

  it("says a component's status when it is not stable, and that one is React only", () => {
    const result = describeCatalog(["PromptInput", "Confirmation.approve", "Chart", "Alert"]);
    if (!result.ok) throw new Error("Refused");
    expect(result.components.PromptInput?.status).toBe("preview");
    expect(result.components.PromptInput).not.toHaveProperty("reactOnly");
    expect(result.components["Confirmation.approve"]).not.toHaveProperty("status");
    expect(result.components.Chart).toMatchObject({ status: "ecosystem", reactOnly: true });
    expect(result.components.Alert).not.toHaveProperty("status");
  });

  it("refuses a name that is not in the catalog, listing the catalog", () => {
    const result = describeCatalog(["Alert", "Nope"]);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.issues[0]).toMatchObject({ path: "names", allowed: components });
  });

  it("documents every command the protocol takes", () => {
    expect(Object.keys(COMMANDS).sort()).toEqual([
      "field",
      "graft",
      "insert",
      "layout",
      "load",
      "move",
      "prop",
      "remove",
      "replace",
      "text",
      "unwrap",
      "wrap",
    ]);
  });
});

describe("wrap and unwrap through apply", () => {
  it("wraps and adds beside in one batch: one history step, the changes by id", () => {
    const state = start();
    const result = applied(state, [
      { type: "wrap", ids: ["detail"], layout: "row", id: "line" },
      insert("Badge", at("line", 1), "tag"),
    ]);
    expect(result.editor.past).toHaveLength(1);
    expect(result.editor.doc.nodes.find((node) => node.id === "line")?.children).toEqual([
      "detail",
      "tag",
    ]);
    expect(result.changes).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ type: "added", id: "line", component: "Stack" }),
        expect.objectContaining({ type: "moved", id: "detail", parent: "line", from: "root" }),
        expect.objectContaining({ type: "added", id: "tag" }),
      ]),
    );
    const back = applied(result.editor, [{ type: "undo" }]);
    expect(back.editor.doc).toEqual(state.doc);
  });

  it("unwraps, saying the container went and its children moved", () => {
    const wrapped = applied(start(), [{ type: "wrap", ids: ["title", "detail"], layout: "grid" }]);
    const result = applied(wrapped.editor, [{ type: "unwrap", id: "n1" }]);
    expect(result.changes).toEqual(
      expect.arrayContaining([
        { type: "removed", id: "n1", component: "Grid" },
        expect.objectContaining({ type: "moved", id: "title", parent: "root", index: 0 }),
      ]),
    );
  });

  it("refuses a malformed or impossible wrap with the command's path", () => {
    const state = start();
    expect(refused(state, [{ type: "wrap", ids: "title", layout: "row" }]).issues[0]).toMatchObject(
      {
        path: "commands.0.ids",
      },
    );
    expect(
      refused(state, [{ type: "wrap", ids: ["title"], layout: "flex" }]).issues[0],
    ).toMatchObject({
      path: "commands.0.layout",
      allowed: ["row", "column", "grid"],
    });
    expect(
      refused(state, [{ type: "wrap", ids: ["title"], layout: "row", at: 1 }]).issues[0],
    ).toMatchObject({
      path: "commands.0.at",
    });
    const all = refused(state, [
      { type: "wrap", ids: ["title"], layout: "row", id: "w" },
      { type: "unwrap", id: "root" },
    ]);
    expect(all.issues[0]).toMatchObject({ path: "commands.1.id", command: 1 });
    expect(refused(state, [{ type: "unwrap" }]).issues[0]).toMatchObject({ path: "commands.0.id" });
  });
});

describe("malformed commands", () => {
  const cases: [string, unknown, string, boolean][] = [
    ["not an object", "insert", "commands.0.type", true],
    ["no type", {}, "commands.0.type", true],
    ["unknown type", { type: "rename" }, "commands.0.type", true],
    ["undo with more", { type: "undo", extra: 1 }, "commands.0.extra", true],
    ["remove without id", { type: "remove" }, "commands.0.id", false],
    ["id not a string", { type: "select", id: 5 }, "commands.0.id", false],
    ["move without at", { type: "move", id: "title" }, "commands.0.at", false],
    [
      "at without index",
      { type: "move", id: "title", at: { parent: "root" } },
      "commands.0.at",
      false,
    ],
    [
      "move with an extra key",
      { type: "move", id: "title", at: at("root", 0), x: 1 },
      "commands.0.x",
      true,
    ],
    ["load without doc", { type: "load" }, "commands.0.doc", false],
    ["text without a string", { type: "text", id: "title", value: 5 }, "commands.0.value", false],
    ["prop without key", { type: "prop", id: "title" }, "commands.0.key", false],
    [
      "insert without component",
      { type: "insert", at: at("root", 0) },
      "commands.0.component",
      true,
    ],
    [
      "insert with an extra key",
      { type: "insert", component: "Divider", at: at("root", 0), extra: 1 },
      "commands.0.extra",
      true,
    ],
    [
      "insert with a bad locale",
      { type: "insert", component: "Divider", at: at("root", 0), locale: "fr" },
      "commands.0.locale",
      true,
    ],
    [
      "insert with text not a string",
      { type: "insert", component: "Heading", at: at("root", 0), text: 1 },
      "commands.0.text",
      false,
    ],
    [
      "insert with props not scalars",
      { type: "insert", component: "Divider", at: at("root", 0), props: { a: [{ b: {} }] } },
      "commands.0.props",
      false,
    ],
    [
      "graft without nodes",
      { type: "graft", at: at("root", 0), root: "a" },
      "commands.0.nodes",
      false,
    ],
    [
      "graft without root",
      { type: "graft", at: at("root", 0), nodes: [{ id: "a", component: "Divider" }] },
      "commands.0.root",
      false,
    ],
    [
      "graft with a bad node",
      {
        type: "graft",
        at: at("root", 0),
        root: "a",
        nodes: [{ id: "a", component: "Divider", style: 1 }],
      },
      "commands.0.nodes.0",
      true,
    ],
  ];

  it.each(cases)("refuses %s", (_name, command, path, closed) => {
    const state = start();
    const result = refused(state, [command]);
    expect(result.revision).toBe(revisionOf(state.doc));
    const [issue] = result.issues;
    expect(issue).toMatchObject({ code: "invalid-command", path, command: 0, severity: "error" });
    expect(issue?.message).toBeTruthy();
    expect(issue?.hint).toBeTruthy();
    if (closed) expect(Array.isArray(issue?.allowed)).toBe(true);
  });

  it("names the position of a malformed command in the batch", () => {
    const result = refused(start(), [{ type: "select", id: "title" }, { type: "remove" }]);
    expect(result.issues[0]).toMatchObject({ command: 1, path: "commands.1.id" });
  });

  it("accepts a command whose shape is right and checks its meaning later", () => {
    const result = refused(start(), [{ type: "remove", id: "ghost" }]);
    expect(result.issues[0]).toMatchObject({
      path: "commands.0.id",
      message: expect.stringContaining("ghost"),
    });
  });
});

describe("replace through apply", () => {
  const find = (doc: Document, id: string) => doc.nodes.find((node) => node.id === id);
  const boxed = () =>
    applied(start(), [
      insert("Stack", at("root", 4), "box", {
        props: {
          direction: "row",
          gap: 2,
          justifyContent: "space-between",
          alignItems: "baseline",
        },
      }),
      insert("Badge", at("box", 0), "tag"),
      insert("Badge", at("box", 1), "other"),
      { type: "layout", id: "box", layout: { width: "fill", padding: 2 } },
    ]).editor;

  it("turns a stack into a grid in place: the same id, children, place; one step of the history", () => {
    const state = boxed();
    const result = applied(state, [{ type: "replace", id: "box", component: "Grid" }]);
    const doc = result.editor.doc;
    const grid = find(doc, "box");
    expect(grid?.component).toBe("Grid");
    expect(grid?.children).toEqual(["tag", "other"]);
    expect(find(doc, "root")?.children).toEqual(["title", "detail", "updates", "save", "box"]);
    // Left out, the props the grid has too are kept, with a value it takes: direction is no
    // Grid's prop; "space-between" spaces its columns, "baseline" lines its items up.
    expect(grid?.props).toEqual({
      gap: 2,
      justifyContent: "space-between",
      alignItems: "baseline",
    });
    expect(grid?.layout).toEqual({ width: "fill", padding: 2 });
    expect(result.editor.past).toHaveLength(state.past.length + 1);
    expect(result.changes).toEqual([
      { type: "replaced", id: "box", before: "Stack", after: "Grid" },
      { type: "prop", id: "box", key: "direction", before: "row" },
    ]);
    const undone = applied(result.editor, [{ type: "undo" }]);
    expect(undone.editor.doc).toEqual(state.doc);
    expect(undone.changes).toContainEqual({
      type: "replaced",
      id: "box",
      before: "Grid",
      after: "Stack",
    });
    expect(applied(undone.editor, [{ type: "redo" }]).editor.doc).toEqual(doc);
  });

  it("keeps a prop the new component has only with a value it takes", () => {
    const state = applied(start(), [
      insert("Grid", at("root", 4), "cells", {
        props: { columns: 2, gap: 2, justifyContent: "stretch", alignItems: "center" },
      }),
    ]).editor;
    const result = applied(state, [{ type: "replace", id: "cells", component: "Stack" }]);
    // "stretch" grows a Grid's auto columns; a Stack's line has no such value: it goes.
    expect(find(result.editor.doc, "cells")?.props).toEqual({ gap: 2, alignItems: "center" });
    expect(result.changes).toContainEqual({
      type: "prop",
      id: "cells",
      key: "justifyContent",
      before: "stretch",
    });
  });

  it("writes the props given, and leaves the children what the new container refuses of their layout", () => {
    const grid = applied(boxed(), [
      { type: "replace", id: "box", component: "Grid", props: { columns: 3 } },
      { type: "layout", id: "tag", layout: { span: { columns: 2 } } },
    ]).editor;
    expect(find(grid.doc, "box")?.props).toEqual({ columns: 3 });
    const back = applied(grid, [
      { type: "replace", id: "box", component: "Stack", props: { direction: "row" } },
    ]);
    expect(find(back.editor.doc, "tag")?.layout).toBeUndefined();
    expect(back.changes).toContainEqual({
      type: "layout",
      id: "tag",
      before: { span: { columns: 2 } },
    });
  });

  it("replaces the root with another container, and nothing changes for the same component", () => {
    const state = start();
    const result = applied(state, [{ type: "replace", id: "root", component: "Grid" }]);
    expect(result.editor.doc.root).toBe("root");
    expect(find(result.editor.doc, "root")?.component).toBe("Grid");
    expect(find(result.editor.doc, "root")?.children).toEqual(find(state.doc, "root")?.children);
    const same = applied(state, [{ type: "replace", id: "root", component: "Stack" }]);
    expect(same.changes).toEqual([]);
    expect(same.editor.doc).toBe(state.doc);
  });

  it("refuses what would not hold, with the components it could become", () => {
    const state = applied(start(), [
      insert("Alert", at("root", 0), "note"),
      insert("Button", at("note", 0), "act"),
      insert("Stack", at("root", 1), "box"),
      insert("Badge", at("box", 0), "tag"),
    ]).editor;
    const root = refused(state, [{ type: "replace", id: "root", component: "Button" }]).issues[0];
    expect(root).toMatchObject({ path: "commands.0.component", nodeId: "root" });
    expect(root?.message).toMatch(/root is a container/);
    expect(root?.allowed).toContain("Grid");
    expect(root?.allowed).not.toContain("Button");
    const text = refused(state, [{ type: "replace", id: "title", component: "Stack" }]).issues[0];
    expect(text?.message).toMatch(/holds no text/);
    expect(text?.allowed).toContain("Text");
    const kids = refused(state, [{ type: "replace", id: "box", component: "Divider" }]).issues[0];
    expect(kids?.message).toMatch(/holds no child nodes/);
    const slot = refused(state, [{ type: "replace", id: "act", component: "Stack" }]).issues[0];
    expect(slot).toMatchObject({ path: "commands.0.component", nodeId: "act" });
    expect(slot?.allowed).toContain("Button");
    expect(
      refused(state, [{ type: "replace", id: "box", component: "Nothing" }]).issues[0],
    ).toMatchObject({ path: "commands.0.component" });
    expect(
      refused(state, [{ type: "replace", id: "box", component: "Grid", at: 1 }]).issues[0],
    ).toMatchObject({ path: "commands.0.at" });
    expect(
      refused(state, [{ type: "replace", id: "box", component: "Grid", props: 3 }]).issues[0],
    ).toMatchObject({ path: "commands.0.props" });
  });
});

describe("rows a command writes (a chart's or a table's data)", () => {
  const ROWS = [
    { name: "Ada", age: 36, admin: true, team: null },
    { name: "Lin", age: 29, admin: false, team: "core" },
  ];
  const withTable = () => applied(start(), [insert("DataTable", at("root", 0), "t")]).editor;
  const props = (state: Editor, id: string) =>
    state.doc.nodes.find((node) => node.id === id)?.props ?? {};
  const prop = (key: string, value: unknown) => ({ type: "prop", id: "t", key, value });

  it("sets them with a prop command, as the change says", () => {
    const result = applied(withTable(), [prop("data", ROWS)]);
    expect(props(result.editor, "t").data).toEqual(ROWS);
    expect(result.changes).toContainEqual(
      expect.objectContaining({ type: "prop", id: "t", key: "data", after: ROWS }),
    );
    const columns = [{ accessorKey: "name", header: "Name", size: 120 }];
    expect(props(applied(result.editor, [prop("columns", columns)]).editor, "t").columns).toEqual(
      columns,
    );
  });

  it("takes them in an insert's, a replace's and a graft's props, and in a loaded document", () => {
    const inserted = applied(start(), [
      insert("Chart", at("root", 0), "c", { props: { data: ROWS, dataKeys: ["age"] } }),
    ]).editor;
    expect(props(inserted, "c").data).toEqual(ROWS);
    const replaced = applied(withTable(), [
      { type: "replace", id: "t", component: "Chart", props: { data: ROWS } },
    ]).editor;
    expect(props(replaced, "t").data).toEqual(ROWS);
    const grafted = applied(start(), [
      {
        type: "graft",
        at: at("root", 0),
        root: "g",
        nodes: [{ id: "g", component: "DataTable", props: { data: ROWS, columns: [] } }],
      },
    ]).editor;
    expect(props(grafted, "g").data).toEqual(ROWS);
    const loaded = applied(start(), [
      { type: "load", doc: JSON.parse(JSON.stringify(grafted.doc)) },
    ]);
    expect(props(loaded.editor, "g").data).toEqual(ROWS);
  });

  it("refuses a row that is not flat before anything is applied, at the row and the key", () => {
    const state = withTable();
    const result = refused(state, [prop("data", [{ name: { first: "Ada" } }])]);
    expect(result.revision).toBe(revisionOf(state.doc));
    expect(result.issues).toEqual([
      {
        code: "invalid-prop",
        path: "nodes.t.props.data.0.name",
        message: 'Row 1: "name" holds an object: a record is flat.',
        hint: 'Give "name" text, a number, true or false, or null.',
        severity: "error",
        nodeId: "t",
        found: "object",
        command: 0,
      },
    ]);
    expect(
      refused(start(), [insert("DataTable", at("root", 0), "t", { props: { data: [[1, 2]] } })])
        .issues[0],
    ).toMatchObject({ code: "invalid-command", path: "commands.0.props" });
  });

  it("says where a value of no shape a prop holds goes wrong, and what it holds there", () => {
    const first = (value: unknown, key = "data") =>
      refused(withTable(), [{ type: "select", id: "root" }, prop(key, value)]).issues[0];
    // The later row, the key in it: a list in a cell, and the batch's position of the command.
    expect(first([ROWS[0], { name: "Lin", tags: ["a"] }])).toMatchObject({
      code: "invalid-prop",
      path: "nodes.t.props.data.1.tags",
      message: 'Row 2: "tags" holds a list: a record is flat.',
      found: "list",
      command: 1,
    });
    // An item that is no row among rows, and one no list of plain values takes.
    expect(first([ROWS[0], "Lin"])).toMatchObject({
      path: "nodes.t.props.data.1",
      message: "Item 2 is text among rows: a list holds rows or plain values, not both.",
      found: "text",
    });
    expect(first([1, [2]], "pageSizeOptions")).toMatchObject({
      path: "nodes.t.props.pageSizeOptions.1",
      message: "Item 2 is a list: a list holds text, numbers, true or false, or rows.",
      found: "list",
    });
    // The value itself: a row not in a list, a range not of two texts, null.
    expect(first({ name: "Ada" })).toMatchObject({
      path: "nodes.t.props.data",
      found: "object",
      hint: "Put rows in a list: [{ … }].",
    });
    expect(first({ start: 1, end: 2 }, "caption")).toMatchObject({
      path: "nodes.t.props.caption",
      message: "A range is { start, end }, both dates written as text.",
    });
    expect(first(null)).toMatchObject({ path: "nodes.t.props.data", found: "null" });
  });

  it("checks them against the field's type in the catalog", () => {
    // A column holds the keys its record names, `accessorKey` always.
    expect(refused(withTable(), [prop("columns", [{ header: "Name" }])]).issues[0]).toMatchObject({
      code: "invalid-prop",
      path: "nodes.t.props.columns.0",
    });
    expect(
      refused(withTable(), [prop("columns", [{ accessorKey: "a", width: 3 }])]).issues[0],
    ).toMatchObject({ code: "invalid-prop" });
    // A list of rows is no list of scalars, and the other way round.
    expect(refused(withTable(), [prop("data", ["Ada"])]).issues[0]).toMatchObject({
      code: "invalid-prop",
    });
    expect(
      refused(withTable(), [{ type: "prop", id: "t", key: "pageSizeOptions", value: ROWS }])
        .issues[0],
    ).toMatchObject({ code: "invalid-prop" });
  });

  it("refuses more rows than the field takes, and a text longer than a document's", () => {
    const many = Array.from({ length: 1001 }, (_, index) => ({ n: index }));
    expect(refused(withTable(), [prop("data", many)]).issues[0]).toMatchObject({
      code: "invalid-prop",
      path: "nodes.t.props.data",
    });
    const long = [{ note: "x".repeat(rules.limits.maxStringLength + 1) }];
    expect(refused(withTable(), [prop("data", long)]).issues[0]).toMatchObject({
      code: "too-long",
      path: "nodes.t.props.data.0.note",
    });
  });

  it("refuses a row of too many keys, a key too long or unsafe, and rows too large in all", () => {
    const wide = Object.fromEntries(
      Array.from({ length: ROW_LIMITS.keys + 1 }, (_, index) => [`k${index}`, index]),
    );
    expect(refused(withTable(), [prop("data", [wide])]).issues[0]).toMatchObject({
      code: "invalid-prop",
      path: "nodes.t.props.data.0",
      nodeId: "t",
    });
    const key = "k".repeat(ROW_LIMITS.keyLength + 1);
    expect(refused(withTable(), [prop("data", [{ [key]: 1 }])]).issues[0]).toMatchObject({
      code: "too-long",
    });
    const unsafe = JSON.parse('[{ "__proto__": "x" }]');
    expect(refused(withTable(), [prop("data", unsafe)]).issues[0]).toMatchObject({
      code: "unsafe-key",
      path: "nodes.t.props.data.0.__proto__",
    });
    const row = { text: "y".repeat(1000) };
    const large = Array.from({ length: Math.ceil(ROW_LIMITS.chars / 1000) + 1 }, () => row);
    expect(refused(withTable(), [prop("data", large)]).issues[0]).toMatchObject({
      code: "too-long",
      path: "nodes.t.props.data",
    });
  });

  it("refuses the same rows in a document read whole", () => {
    const doc = withTable().doc;
    const wide = Object.fromEntries(
      Array.from({ length: ROW_LIMITS.keys + 1 }, (_, index) => [`k${index}`, index]),
    );
    const nodes = doc.nodes.map((node) =>
      node.id === "t" ? { ...node, props: { ...node.props, data: [wide] } } : node,
    );
    expect(() => importJson(JSON.stringify({ ...doc, nodes }))).toThrow(/more than 50/);
    expect(importJson(JSON.stringify(doc)).nodes).toEqual(doc.nodes);
  });
});
