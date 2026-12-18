import { describe, expect, it } from "vitest";
import { createCatalog } from "../catalog/catalog";
import { createDataStore } from "../data";
import type { GenDocumentInput, GenTree, JsonObject } from "../format";
import { collectForm, expandTree, type Instance, walkInstances } from "../instances";
import { anchorsOf, parseRef, type Scope } from "../refs";
import { createDocumentStream, createPatchStream } from "../stream";
import { validateDocument } from "../validate";
import { catalog } from "./fixtures/documents";

const people = (count: number) =>
  Array.from({ length: count }, (_, i) => ({
    id: `u${i}`,
    name: `Person ${i}`,
    admin: i % 2 === 0,
  }));

/** A list of people, each a Text; an empty state; the names read relatively and by name. */
const list = (items: unknown[] = people(3)): GenDocumentInput => ({
  version: "1.1",
  root: "page",
  nodes: [
    { id: "page", component: "Stack", children: ["person"] },
    {
      id: "person",
      component: "Text",
      each: { in: "/people", as: "p", key: "/id", empty: "nobody" },
      bind: {
        children: {
          op: "concat",
          args: [{ ref: "0/name" }, " (#", { op: "add", args: [{ ref: "$p#" }, 1] }, ")"],
        },
      },
    },
    { id: "nobody", component: "Text", children: "Nobody yet." },
  ],
  data: { people: items as JsonObject[] },
});

const texts = (tree: GenTree, data = tree.data) => {
  const expansion = expandTree(tree, catalog, { data, locale: "en" });
  const root = expansion.root;
  if (root === undefined) return [];
  return [...walkInstances(root)]
    .filter((instance) => instance.node.component === "Text")
    .map((instance) => instance.resolved.text);
};

const tree = (input: GenDocumentInput) => {
  const result = validateDocument(input, catalog);
  if (result.tree === undefined) throw new Error(JSON.stringify(result.errors));
  return result;
};

describe("repeats", () => {
  it("renders a node per item, reading the item, its index, and the empty state", () => {
    const result = tree(list());
    expect(result.errors).toEqual([]);
    expect(texts(result.tree as GenTree)).toEqual([
      "Person 0 (#1)",
      "Person 1 (#2)",
      "Person 2 (#3)",
    ]);
    expect(texts(tree(list([])).tree as GenTree)).toEqual(["Nobody yet."]);
  });

  it("filters items with when, and shows the empty state when none is left", () => {
    const input = list();
    const person = input.nodes[1];
    if (person === undefined) throw new Error("fixture");
    person.when = { ref: "0/admin" };
    expect(texts(tree(input).tree as GenTree)).toEqual(["Person 0 (#1)", "Person 2 (#3)"]);
    const none = list(people(3).map((p) => ({ ...p, admin: false })));
    (none.nodes[1] as { when?: unknown }).when = "0/admin";
    expect(texts(tree(none).tree as GenTree)).toEqual(["Nobody yet."]);
  });

  it("nests repeats, each reading its own item and the one around it", () => {
    const input: GenDocumentInput = {
      version: "1.1",
      root: "teams",
      nodes: [
        { id: "teams", component: "Stack", children: ["team"] },
        {
          id: "team",
          component: "Stack",
          each: { in: "/teams", key: "/name" },
          children: ["member"],
        },
        {
          id: "member",
          component: "Text",
          each: { in: "0/members" },
          bind: { children: { op: "concat", args: [{ ref: "1/name" }, ": ", { ref: "0" }] } },
        },
      ],
      data: {
        teams: [
          { name: "A", members: ["x", "y"] },
          { name: "B", members: ["z"] },
        ],
      },
    };
    const result = tree(input);
    expect(result.errors).toEqual([]);
    expect(texts(result.tree as GenTree)).toEqual(["A: x", "A: y", "B: z"]);
  });

  it("caps items per repeat and nodes in all, with a warning, nested repeats included", () => {
    const small = createCatalog({ limits: { maxItems: 5, maxRenderedNodes: 12 } });
    const result = validateDocument(list(people(50)), small);
    const expansion = expandTree(result.tree as GenTree, small, {
      data: (result.tree as GenTree).data,
      locale: "en",
    });
    expect(expansion.caps.get("person")).toBe(5);
    expect(expansion.errors.map((error) => error.code)).toEqual(["too-many-items"]);

    const nested: GenDocumentInput = {
      version: 1,
      root: "rows",
      nodes: [
        { id: "rows", component: "Stack", children: ["row"] },
        { id: "row", component: "Stack", each: { in: "/rows" }, children: ["cell"] },
        { id: "cell", component: "Text", each: { in: "0/cells" }, bind: { children: "0" } },
      ],
      data: { rows: Array.from({ length: 5 }, () => ({ cells: ["a", "b", "c", "d", "e"] })) },
    };
    const capped = expandTree(validateDocument(nested, small).tree as GenTree, small, {
      data: nested.data as JsonObject,
      locale: "en",
    });
    expect(capped.count).toBeLessThanOrEqual(12);
    expect(capped.errors.length).toBeGreaterThan(0);
  });

  it("refuses repeats that cannot work, with hints", () => {
    const bad: GenDocumentInput = {
      version: 1,
      root: "page",
      nodes: [
        { id: "page", component: "Stack", children: ["a", "b", "c", "d"] },
        { id: "a", component: "Text", each: { in: "javascript:1" } as never, children: "x" },
        { id: "b", component: "Text", bind: { children: "0/name" } },
        { id: "c", component: "Text", bind: { children: "$nobody/name" } },
        { id: "d", component: "Stack", each: { in: "/x", as: "d" }, children: ["e"] },
        { id: "e", component: "Text", each: { in: "0/y", as: "d" }, children: "y" },
      ],
    };
    const result = validateDocument(bad, catalog);
    expect(result.errors.map((error) => `${error.code} ${error.path}`)).toEqual([
      "invalid-repeat nodes.a.each.in",
      "invalid-binding nodes.b.bind.children",
      "invalid-binding nodes.c.bind.children",
      "invalid-repeat nodes.e.each",
    ]);
    for (const error of result.errors) expect(error.hint.length).toBeGreaterThan(0);
    const root = validateDocument(
      { version: 1, root: "r", nodes: [{ id: "r", component: "Stack", each: { in: "/x" } }] },
      catalog,
    );
    expect(root.errors.map((error) => error.code)).toEqual(["invalid-repeat"]);
    expect(root.tree?.nodes.get("r")?.each).toBeUndefined();
    const deep = createCatalog({ limits: { maxRepeatDepth: 1 } });
    const nested = validateDocument(
      {
        version: 1,
        root: "r",
        nodes: [
          { id: "r", component: "Stack", children: ["a"] },
          { id: "a", component: "Stack", each: { in: "/x" }, children: ["b"] },
          { id: "b", component: "Text", each: { in: "0/y" }, children: "y" },
        ],
      },
      deep,
    );
    expect(nested.errors.map((error) => error.path)).toEqual(["nodes.b.each"]);
  });

  it("checks the empty node where it shows: in the repeat's parent", () => {
    const input = list();
    input.nodes[2] = { id: "nobody", component: "Field.label", children: "No one" };
    const result = validateDocument(input, catalog);
    expect(result.errors.map((error) => error.code)).toContain("disallowed-child");
    expect(result.tree?.nodes.get("person")?.each?.empty).toBeUndefined();
  });

  it("holds a node back while its each or when is still arriving", () => {
    const text = JSON.stringify(list());
    const stream = createDocumentStream(catalog);
    const cut = text.indexOf('"/people"') + 4;
    const partial = stream.push(text.slice(0, cut));
    expect(partial.nodes.has("person")).toBe(false);
    expect(partial.errors).toEqual([]);
    stream.push(text.slice(cut));
    const done = stream.end();
    expect(done.errors).toEqual([]);
    expect(done.nodes.get("person")?.each?.in).toBe("/people");
  });

  it("streams character by character without an error or a wrong node on the way", () => {
    // As the schema orders a node's fields: what decides whether and how often it shows first.
    const input = list();
    const { id, component, each, bind } = input.nodes[1] as Required<
      GenDocumentInput["nodes"][number]
    >;
    input.nodes[1] = {
      id,
      component,
      each,
      when: { op: "not", args: [{ ref: "0/hidden" }] },
      loading: "/busy",
      bind,
    };
    const text = JSON.stringify(input);
    const stream = createDocumentStream(catalog);
    for (const char of text) {
      const snapshot = stream.push(char);
      expect(snapshot.errors).toEqual([]);
      const person = snapshot.nodes.get("person");
      // A repeat is drawn only once its list and condition are whole.
      if (person !== undefined) {
        expect(person.each?.in).toBe("/people");
        expect(person.when).toEqual({ op: "not", args: [{ ref: "0/hidden" }] });
      }
    }
    const done = stream.end();
    expect(done.errors).toEqual([]);
    expect(texts(done)).toEqual(texts(tree(input).tree as GenTree));
  });

  it("moves, appends and removes data by patch, keeping untouched nodes", () => {
    const stream = createPatchStream(catalog, { initial: list() });
    const before = stream.getSnapshot();
    const moved = stream.apply({ op: "move", from: "/people/2", path: "/people/0" });
    expect(moved.errors).toEqual([]);
    expect(texts(moved).slice(0, 1)).toEqual(["Person 2 (#1)"]);
    expect(moved.nodes.get("person")).toBe(before.nodes.get("person"));
    const appended = stream.apply({
      op: "data",
      path: "/people/-",
      value: { id: "u9", name: "New" },
    });
    expect(texts(appended)).toHaveLength(4);
    const removed = stream.apply({ op: "data", path: "/people/0", value: null });
    expect(texts(removed)[0]).toBe("Person 0 (#1)");
    const refused = stream.apply({ op: "move", from: "/people", path: "/people/0" });
    expect(refused.errors.map((error) => error.code)).toContain("invalid-op");
    const proto = stream.apply({ op: "move", from: "/people/0", path: "/__proto__/x" });
    expect(proto.errors.map((error) => error.code)).toContain("invalid-binding");
    expect(({} as Record<string, unknown>).x).toBeUndefined();
  });

  it("sets and removes a node's when and each by patch, and removes the empty node with its repeat", () => {
    const stream = createPatchStream(catalog, { initial: list() });
    const hidden = stream.apply({
      op: "field",
      id: "person",
      field: "when",
      value: { literal: false },
    });
    expect(hidden.errors).toEqual([]);
    expect(texts(hidden)).toEqual(["Nobody yet."]);
    const shown = stream.apply({ op: "field", id: "person", field: "when", value: null });
    expect(texts(shown)).toHaveLength(3);
    const bad = stream.apply({ op: "field", id: "person", field: "props", value: {} });
    expect(bad.errors.map((error) => error.code)).toContain("invalid-op");
    const gone = stream.apply({ op: "remove", id: "person" });
    expect(gone.nodes.has("nobody")).toBe(false);
  });
});

describe("data store anchors", () => {
  it("keeps a change made on a keyed item with that item when the list is reordered", () => {
    const base: JsonObject = { people: people(3) };
    const store = createDataStore(base);
    const ref = parseRef("/people");
    if (ref === undefined) throw new Error("ref");
    const scope: Scope = {
      parent: undefined,
      name: undefined,
      list: ref,
      key: "s:u1",
      keyPointer: ["id"],
    };
    const path = ["people", "1", "name"];
    store.write("/people/1/name", "Changed", anchorsOf(scope, path, store.get()));
    const [u0, u1, u2] = people(3) as unknown as [JsonObject, JsonObject, JsonObject];
    store.setBase({ people: [u1, u0, u2] });
    expect(store.read("/people/0/name")).toBe("Changed");
    expect(store.read("/people/1/name")).toBe("Person 0");
    store.setBase({ people: [u2, u0] });
    expect(JSON.stringify(store.get())).not.toContain("Changed");
    expect(store.read("/people/1/name")).toBe("Person 0");
  });
});

describe("collectForm", () => {
  it("collects named values, lists for repeated controls, and what blocks the submit", () => {
    const input: GenDocumentInput = {
      version: 1,
      root: "form",
      nodes: [
        {
          id: "form",
          component: "Stack",
          children: ["email-field", "agree", "line"],
          on: { submit: { action: "send-message" } },
        },
        { id: "email-field", component: "Field", props: { required: true }, children: ["email"] },
        { id: "email", component: "Input", props: { name: "email" }, bind: { value: "/email" } },
        {
          id: "agree",
          component: "Checkbox",
          props: { label: "Agree" },
          bind: { checked: "/agree", invalid: { op: "not", args: [{ ref: "/agree" }] } },
        },
        {
          id: "line",
          component: "Input",
          each: { in: "/lines", key: "/id" },
          props: { name: "qty", label: "Quantity" },
          bind: { value: "0/qty" },
        },
      ],
      data: {
        email: "",
        agree: false,
        lines: [
          { id: "a", qty: "1" },
          { id: "b", qty: "2" },
        ],
      },
    };
    const result = validateDocument(input, catalog);
    expect(result.errors).toEqual([]);
    const tree = result.tree as GenTree;
    const root = expandTree(tree, catalog, { data: tree.data, locale: "en" }).root as Instance;
    const collected = collectForm(root, catalog);
    expect(collected.values).toEqual({ email: "", agree: false, qty: ["1", "2"] });
    expect(collected.invalid.map((control) => [control.nodeId, control.reason])).toEqual([
      ["email", "required"],
      ["agree", "invalid"],
    ]);
  });
});
