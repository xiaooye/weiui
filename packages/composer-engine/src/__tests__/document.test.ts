import { describe, expect, it } from "vitest";
import { type Component, catalog, components, rules, slotFor, takes } from "../catalog.js";
import {
  checkDocument,
  createDocument,
  type DesignNode,
  DocumentError,
  exportJson,
  importJson,
  makeNode,
  makeNodes,
  readDocument,
  revisionOf,
} from "../document.js";

const blank = () => createDocument("en", "blank");
/** A raw document, as someone else would write it. */
const raw = (nodes: unknown[], extra: Record<string, unknown> = {}) => ({
  ...blank(),
  nodes,
  ...extra,
});
const root = (...children: string[]) => ({ id: "root", component: "Stack", children });

describe("createDocument", () => {
  it("makes the English digest by default, and it is valid", () => {
    const doc = createDocument();
    expect(doc.locale).toBe("en");
    expect(doc.root).toBe("root");
    expect(doc.nodes.find((node) => node.id === "title")?.children).toBe("Weekly digest");
    expect(checkDocument(doc).issues).toEqual([]);
  });

  it("makes the Chinese digest, and it is valid", () => {
    const doc = createDocument("zh");
    expect(doc.locale).toBe("zh");
    expect(doc.nodes.find((node) => node.id === "title")?.children).toBe("每周摘要");
    expect(checkDocument(doc).issues).toEqual([]);
  });

  it("makes a blank document that is just a root container", () => {
    const doc = createDocument("zh", "blank");
    expect(doc.nodes).toHaveLength(1);
    expect(doc.nodes[0]).toMatchObject({ id: "root", component: "Stack" });
    expect(checkDocument(doc).issues).toEqual([]);
  });
});

describe("checkDocument", () => {
  it("returns the document when there is nothing to report", () => {
    const { doc, issues } = checkDocument(createDocument());
    expect(issues).toEqual([]);
    expect(doc?.nodes).toHaveLength(5);
  });

  it("reports a component that is not in the catalog", () => {
    const { doc, issues } = checkDocument(
      raw([root("x"), { id: "x", component: "Nope", children: "hi" }]),
    );
    expect(doc).toBeUndefined();
    expect(issues.length).toBeGreaterThan(0);
    expect(issues.every((issue) => issue.severity === "error")).toBe(true);
  });

  it("reports a field of a node that a design cannot edit", () => {
    const { doc, issues } = checkDocument(
      raw([root("x"), { id: "x", component: "Heading", children: "hi", style: "color: red" }]),
    );
    expect(doc).toBeUndefined();
    expect(JSON.stringify(issues)).toContain("style");
  });

  // GenUI's strict validation refuses every unknown field first, so checkDocument has no
  // unknown-field issue of its own: a stray key, anywhere, is an invalid document.
  it("refuses an unknown key on a node, on the root and on the document, and an unknown prop", () => {
    const stray = (node: Record<string, unknown>) => checkDocument(raw([root("x"), node]));
    for (const result of [
      stray({ id: "x", component: "Heading", extra: 1 }),
      checkDocument(raw([{ ...root(), extra: 1 }])),
      checkDocument(raw([root()], { extra: 1 })),
      stray({ id: "x", component: "Button", props: { nope: 1 } }),
    ]) {
      expect(result.doc).toBeUndefined();
      expect(result.issues).not.toEqual([]);
      expect(result.issues.every((issue) => issue.severity === "error")).toBe(true);
    }
  });

  it("reports a field of the document that a design cannot edit", () => {
    const { doc, issues } = checkDocument(raw([root()], { title: "mine" }));
    expect(doc).toBeUndefined();
    expect(JSON.stringify(issues)).toContain("title");
  });

  it("reports a root that is not a container, naming the containers", () => {
    const { issues } = checkDocument({ ...blank(), nodes: [{ id: "root", component: "Button" }] });
    const issue = issues.find((item) => item.path.endsWith("component"));
    expect(issue?.allowed).toContain("Stack");
    expect(issue?.allowed).not.toContain("Button");
  });

  it("reports a date range as a state value", () => {
    const { doc, issues } = checkDocument(
      raw([
        root("cal"),
        {
          id: "cal",
          component: "Calendar",
          props: { mode: "range", value: { start: "2026-01-01", end: "2026-01-09" } },
        },
      ]),
    );
    expect(doc).toBeUndefined();
    expect(issues.some((issue) => issue.path === "nodes.cal.props.value")).toBe(true);
  });

  it("accepts one date as a state value", () => {
    const { issues } = checkDocument(
      raw([root("cal"), { id: "cal", component: "Calendar", props: { value: "2026-01-01" } }]),
    );
    expect(issues).toEqual([]);
  });

  it("reports a child its parent does not take", () => {
    const { doc, issues } = checkDocument(
      raw([
        root("t"),
        { id: "t", component: "Tabs.trigger", children: "x", props: { value: "a" } },
      ]),
    );
    expect(doc).toBeUndefined();
    expect(issues.some((issue) => issue.code === "disallowed-child")).toBe(true);
  });

  it("collects every issue instead of stopping at the first", () => {
    const { issues } = checkDocument(
      raw(
        [
          root("x", "cal"),
          { id: "x", component: "Nope" },
          {
            id: "cal",
            component: "Calendar",
            props: { value: { start: "2026-01-01", end: "2026-01-09" } },
          },
        ],
        { title: "mine" },
      ),
    );
    expect(issues.length).toBeGreaterThanOrEqual(2);
  });

  it.each([null, undefined, 5, "text", [], {}, { nodes: 3 }])("never throws on %j", (input) => {
    const { doc, issues } = checkDocument(input);
    expect(doc).toBeUndefined();
    expect(issues.length).toBeGreaterThan(0);
  });
});

describe("readDocument", () => {
  it("returns a valid document", () => {
    expect(readDocument(createDocument()).root).toBe("root");
  });

  it("throws a DocumentError that carries the issues", () => {
    const bad = raw([root("x"), { id: "x", component: "Nope" }]);
    let caught: unknown;
    try {
      readDocument(bad);
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(DocumentError);
    const { issues } = caught as DocumentError;
    expect(issues).toEqual(checkDocument(bad).issues);
    expect((caught as Error).message).toContain(issues[0]?.message ?? "");
  });
});

describe("revisionOf", () => {
  it("is equal for equal content, in any key order", () => {
    const a = createDocument();
    const b = JSON.parse(JSON.stringify(a));
    const reversed = { nodes: b.nodes, root: b.root, locale: b.locale, version: b.version };
    expect(revisionOf(readDocument(reversed))).toBe(revisionOf(a));
  });

  it("looks like a fixed-width name", () => {
    expect(revisionOf(createDocument())).toMatch(/^[0-9a-f]{16}$/);
  });

  it("changes with a text, a prop, a node, the locale and the order", () => {
    const base = createDocument();
    const was = revisionOf(base);
    const change = (edit: (doc: ReturnType<typeof createDocument>) => void) => {
      const doc = structuredClone(base);
      edit(doc);
      return revisionOf(doc);
    };
    const node = (doc: typeof base, id: string) =>
      doc.nodes.find((item) => item.id === id) as DesignNode;
    const revisions = [
      change((doc) => {
        node(doc, "title").children = "Other";
      }),
      change((doc) => {
        node(doc, "detail").props = { color: "primary" };
      }),
      change((doc) => {
        doc.nodes.push({ id: "extra", component: "Divider" });
      }),
      change((doc) => {
        doc.locale = "zh";
      }),
      change((doc) => {
        node(doc, "root").children = ["detail", "title", "updates", "save"];
      }),
    ];
    expect(new Set([was, ...revisions]).size).toBe(6);
  });
});

describe("exportJson and importJson", () => {
  it("round-trips a document with its revision", () => {
    const doc = createDocument("zh");
    const back = importJson(exportJson(doc));
    expect(back).toEqual(doc);
    expect(revisionOf(back)).toBe(revisionOf(doc));
  });

  it("writes the same text for the same content", () => {
    const doc = createDocument();
    expect(exportJson(doc)).toBe(exportJson(importJson(exportJson(doc))));
  });

  it("refuses text that is not a design", () => {
    expect(() => importJson("{")).toThrow();
    expect(() => importJson('{"nodes": []}')).toThrow(DocumentError);
  });

  it("refuses a source over the document limit", () => {
    expect(() => importJson(" ".repeat(10_000_000))).toThrow();
  });
});

describe("makeNode", () => {
  it("gives placeholder text in the language asked for", () => {
    expect(makeNode("a", "Button", "en").children).toBe("Button");
    expect(makeNode("a", "Button", "zh").children).toBe("按钮");
    expect(makeNode("a", "Heading", "zh").children).toBe("标题");
  });

  it("gives a part its part name as text", () => {
    expect(makeNode("a", "Tabs.trigger", "en").children).toBe("trigger");
  });

  it("gives a container an empty child list", () => {
    expect(makeNode("a", "Stack", "en").children).toEqual([]);
  });

  it("gives a required `value` the node's id, so siblings differ", () => {
    expect(makeNode("one", "Tabs.trigger", "en").props?.value).toBe("one");
  });

  it.each(["Chart", "DataTable"] as const)(
    "starts a new %s with its profile's example data, in a valid document",
    (name) => {
      const example = rules.components.get(name)?.example;
      expect(example).toBeDefined();
      const node = makeNode("a", name, "en");
      expect(node.props).toMatchObject(example ?? {});
      expect(node.props?.data).toEqual(expect.arrayContaining([expect.any(Object)]));
      const doc = { ...blank(), nodes: [{ ...blank().nodes[0], children: ["a"] }, node] };
      expect(checkDocument(doc).issues).toEqual([]);
    },
  );

  it("leaves a component with no example as its fields make it", () => {
    const plain = components.filter((name) => !rules.components.get(name)?.example);
    expect(plain.length).toBeGreaterThan(components.length / 2);
    expect(makeNode("a", "Switch", "en").props).toEqual({ label: "Switch" });
    expect(makeNode("a", "Tabs.trigger", "en").props).toEqual({ value: "a" });
  });

  /** The nodes from the top container down to `name`, each inside the one it needs. */
  function chainOf(name: Component): Component[] {
    const chain: Component[] = [];
    for (let at: Component | undefined = name; at; at = catalog[at].parent) chain.unshift(at);
    return chain;
  }

  it.each(components)("makes a valid %s under the parents it needs", (name) => {
    const chain = chainOf(name);
    const first = chain[0] as Component;
    // Nothing in the catalog is left out: every name has a place under a Stack.
    expect(takes("Stack", first), `Stack takes ${first}`).toBe(true);
    const nodes: DesignNode[] = [{ id: "root", component: "Stack", children: ["c0"] }];
    for (const [index, component] of chain.entries()) {
      // With what it must hold: a trigger's Button, a dialog content's title.
      const [node, ...held] = makeNodes(`c${index}`, component, "en") as [DesignNode];
      const before = (index === 0 ? "Stack" : chain[index - 1]) as Component;
      const slot = slotFor(before, component);
      if (slot !== undefined) node.slot = slot;
      const own = Array.isArray(node.children) ? node.children : [];
      if (index < chain.length - 1) node.children = [...own, `c${index + 1}`];
      nodes.push(node, ...held);
    }
    const { issues } = checkDocument({ ...blank(), nodes });
    expect(issues).toEqual([]);
  });
});
