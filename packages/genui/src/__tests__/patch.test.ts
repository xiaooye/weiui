import { describe, expect, it } from "vitest";
import type { GenTree } from "../format";
import { createPatchStream } from "../stream";
import { catalog, documents } from "./fixtures/documents";

const ndjson = (...ops: object[]) => `${ops.map((op) => JSON.stringify(op)).join("\n")}\n`;

const build = ndjson(
  { op: "add", node: { id: "root", component: "Stack", props: { gap: 3 } } },
  {
    op: "add",
    node: { id: "title", component: "Heading", props: { level: 2 }, children: "Orders" },
    parent: "root",
  },
  { op: "add", node: { id: "note", component: "Text", children: "Loading" }, parent: "root" },
  { op: "add", node: { id: "go", component: "Button", children: "Refresh" }, parent: "root" },
  { op: "on", id: "go", event: "press", action: "save-settings" },
  { op: "text", id: "note", text: "3 orders" },
  { op: "append", id: "note", text: " today" },
  { op: "set", id: "title", prop: "level", value: 3 },
  { op: "data", path: "/filter/query", value: "late" },
  {
    op: "add",
    node: { id: "search", component: "Input", props: { label: "Search" } },
    parent: "root",
    index: 1,
  },
  { op: "bind", id: "search", prop: "value", path: "/filter/query" },
);

describe("createPatchStream", () => {
  it("builds an interface op by op, valid after every character", () => {
    const stream = createPatchStream(catalog);
    let tree: GenTree = stream.getSnapshot();
    for (const char of build) {
      tree = stream.push(char);
      expect(tree.errors).toEqual([]);
      for (const node of tree.nodes.values()) {
        if (typeof node.children === "string") continue;
        for (const child of node.children) expect(tree.nodes.has(child)).toBe(true);
      }
    }
    tree = stream.end();
    expect(tree.errors).toEqual([]);
    expect(tree.root).toBe("root");
    expect(tree.nodes.get("root")?.children).toEqual(["title", "search", "note", "go"]);
    expect(tree.nodes.get("note")?.children).toBe("3 orders today");
    expect(tree.nodes.get("title")?.props).toEqual({ level: 3 });
    expect(tree.nodes.get("go")?.on).toEqual({ press: { action: "save-settings" } });
    expect(tree.nodes.get("search")?.bind).toEqual({ value: "/filter/query" });
    expect(tree.data).toEqual({ filter: { query: "late" } });
  });

  it("shows an added node and growing text before its line ends", () => {
    const stream = createPatchStream(catalog);
    stream.push(ndjson({ op: "add", node: { id: "root", component: "Stack" } }));
    let tree = stream.push(
      '{"op":"add","parent":"root","node":{"id":"t","component":"Text","children":"Hel',
    );
    expect(tree.nodes.get("t")).toMatchObject({ children: "Hel", streaming: true });
    expect(tree.nodes.get("root")?.children).toEqual(["t"]);
    tree = stream.push('lo"}}\n{"op":"append","id":"t","text":" wor');
    expect(tree.nodes.get("t")?.children).toBe("Hello wor");
    tree = stream.push('ld"}\n');
    expect(tree.nodes.get("t")).toMatchObject({ children: "Hello world", streaming: false });
  });

  it("keeps every node an op did not touch the same object", () => {
    const stream = createPatchStream(catalog, { initial: documents.cardList });
    const before = stream.getSnapshot().nodes;
    const tree = stream.push(ndjson({ op: "text", id: "p2-desc", text: "Status page, shipped." }));
    expect(tree.errors).toEqual([]);
    for (const [id, node] of tree.nodes) {
      if (id === "p2-desc") expect(node).not.toBe(before.get(id));
      else expect(node, id).toBe(before.get(id));
    }
    const again = stream.push(ndjson({ op: "text", id: "p2-desc", text: "Status page, shipped." }));
    expect(again.nodes.get("p2-desc")).toBe(tree.nodes.get("p2-desc"));
  });

  it("removes a node with its descendants and slot fillers, and from its parent", () => {
    const stream = createPatchStream(catalog, { initial: documents.settingsPanel });
    const tree = stream.push(ndjson({ op: "remove", id: "danger" }));
    for (const id of ["danger", "danger-alert", "danger-text", "delete"])
      expect(tree.nodes.has(id)).toBe(false);
    expect(tree.nodes.get("tabs")?.children).toEqual(["tab-list", "general"]);
    const slot = stream.push(ndjson({ op: "remove", id: "save" }));
    expect(slot.nodes.get("general-stack")?.children).toEqual(["theme-field", "notify", "volume"]);
    expect(slot.errors).toEqual([]);
  });

  it("refuses bad operations with a hint and leaves the tree as it was", () => {
    const stream = createPatchStream(catalog, { initial: documents.cardList });
    const before = stream.getSnapshot();
    const tree = stream.push(
      `${ndjson(
        { op: "eval", code: "alert(1)" },
        { op: "set", id: "ghost", prop: "level", value: 2 },
        { op: "set", id: "p1-open", prop: "onClick", value: "alert(1)" },
        { op: "set", id: "docs-link", prop: "href", value: "javascript:alert(1)" },
        { op: "add", node: { id: "p1-card", component: "Text", children: "dup" } },
        { op: "add", node: { id: "x", component: "Iframe" } },
        { op: "text", id: "projects", text: "no" },
        { op: "child", id: "p1-name", child: "p2-name" },
        { op: "data", path: "/__proto__/polluted", value: true },
        { op: "data", path: "/a/constructor/prototype", value: { polluted: true } },
        { op: "on", id: "p1-open", event: "press", action: "drop-database" },
        { op: "bind", id: "projects", prop: "children", path: "/x" },
      )}not json\n`,
    );
    expect(tree.errors.map((e) => `${e.code} ${e.path}`)).toEqual([
      "invalid-op ops.0",
      "invalid-op ops.1.id",
      "unknown-prop nodes.p1-open.props.onClick",
      "unsafe-url nodes.docs-link.props.href",
      "duplicate-id ops.4.node.id",
      "unknown-component nodes.x.component",
      "invalid-op ops.6",
      "invalid-op ops.7",
      "invalid-binding ops.8.path",
      "invalid-binding ops.9.path",
      "unknown-action nodes.p1-open.on.press.action",
      "invalid-binding nodes.projects.bind.children",
      "invalid-json ops.12",
    ]);
    for (const error of tree.errors) expect(error.hint.length).toBeGreaterThan(0);
    for (const [id, node] of tree.nodes) expect(node, id).toBe(before.nodes.get(id));
    expect(tree.data).toEqual({});
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
  });

  it("takes parsed operations from a tool call through apply", () => {
    const stream = createPatchStream(catalog);
    stream.apply({ op: "add", node: { id: "root", component: "Text", children: "Hi" } });
    const tree = stream.apply({ op: "append", id: "root", text: "!" });
    expect(tree.nodes.get("root")?.children).toBe("Hi!");
    expect(stream.end().status).toBe("complete");
  });

  it("skips code fences and empty lines", () => {
    const stream = createPatchStream(catalog);
    stream.push("```jsonl\n\n");
    stream.push(ndjson({ op: "add", node: { id: "root", component: "Text", children: "x" } }));
    stream.push("```\n");
    expect(stream.end().errors).toEqual([]);
  });
});
