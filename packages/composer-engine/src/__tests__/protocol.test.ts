import { describe, expect, it } from "vitest";
import { components, notInCatalog } from "../catalog.js";
import { createDocument, type Document, revisionOf } from "../document.js";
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

  it("reports a node that became another component as removed and added", () => {
    const next = structuredClone(before);
    const node = next.nodes.find((item) => item.id === "save");
    if (node) {
      node.component = "Badge";
    }
    expect(diff(before, next)).toEqual([
      { type: "removed", id: "save", component: "Button" },
      { type: "added", id: "save", component: "Badge", parent: "root", index: 3 },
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
      "graft",
      "insert",
      "layout",
      "load",
      "move",
      "prop",
      "remove",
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
      "prop with an object value",
      { type: "prop", id: "title", key: "x", value: { a: { b: 1 } } },
      "commands.0.value",
      false,
    ],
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
      { type: "insert", component: "Divider", at: at("root", 0), props: { a: [{}] } },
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
