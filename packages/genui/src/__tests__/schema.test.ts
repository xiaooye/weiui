import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";
import { createCatalog, DEFAULT_COMPONENTS } from "../catalog/catalog";
import { describeCatalog } from "../describe";
import type { GenDocumentInput } from "../format";
import { documentSchema, patchSchema } from "../schema";
import { validateDocument } from "../validate";
import { catalog, documents } from "./fixtures/documents";

const compile = (schema: object) => new Ajv2020({ strict: true, allErrors: true }).compile(schema);
const size = (schema: object) => JSON.stringify(schema).length;

const full = documentSchema(catalog);
const compact = documentSchema(catalog, { compact: true });
const validators = { full: compile(full), compact: compile(compact) };

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;
const mutate = (base: GenDocumentInput, change: (doc: GenDocumentInput) => void) => {
  const copy = clone(base);
  change(copy);
  return copy;
};

describe("documentSchema", () => {
  it("is valid draft 2020-12, in both modes", () => {
    expect(full.$schema).toBe("https://json-schema.org/draft/2020-12/schema");
    expect(validators.full.schema).toBeDefined();
    expect(validators.compact.schema).toBeDefined();
  });

  it.each(Object.entries(documents))("accepts the %s example", (_, input) => {
    for (const validate of Object.values(validators)) {
      expect(validate(input), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    }
  });

  const hostile: Record<string, GenDocumentInput> = {
    "an unknown component": mutate(documents.cardList, (d) => {
      d.nodes[1]!.component = "Script";
    }),
    "an unknown prop": mutate(documents.cardList, (d) => {
      d.nodes[1]!.props = { level: 2, dangerouslySetInnerHTML: "<b>x</b>" };
    }),
    "an event handler as a prop": mutate(documents.cardList, (d) => {
      d.nodes.find((n) => n.component === "Button")!.props = { onClick: "alert(1)" };
    }),
    "a javascript: link": mutate(documents.cardList, (d) => {
      d.nodes.find((n) => n.component === "Link")!.props = { href: "javascript:alert(1)" };
    }),
    "a data: link": mutate(documents.cardList, (d) => {
      d.nodes.find((n) => n.component === "Link")!.props = { href: "data:text/html,x" };
    }),
    "__proto__ as an id": mutate(documents.cardList, (d) => {
      d.nodes[1]!.id = "__proto__";
    }),
    "__proto__ as a prop": JSON.parse(
      JSON.stringify(documents.cardList).replace(
        '"props":{"gap":4}',
        '"props":{"gap":4,"__proto__":{"x":1}}',
      ),
    ),
    "__proto__ in a data path": mutate(documents.contactForm, (d) => {
      d.nodes.find((n) => n.id === "name")!.bind = { value: "/__proto__/polluted" };
    }),
    "a value outside its enum": mutate(documents.cardList, (d) => {
      d.nodes.find((n) => n.component === "Badge")!.props = { color: "red" };
    }),
    "an undeclared action": mutate(documents.cardList, (d) => {
      d.nodes.find((n) => n.component === "Button")!.on = { press: { action: "eval" } };
    }),
    "a handler as code": mutate(documents.cardList, (d) => {
      d.nodes.find((n) => n.component === "Button")!.on = { press: "alert(1)" as never };
    }),
    "wrong action parameters": mutate(documents.cardList, (d) => {
      d.nodes.find((n) => n.component === "Button")!.on = {
        press: { action: "open-project", params: { id: "javascript:1" } },
      };
    }),
    "a field outside the format": mutate(documents.cardList, (d) => {
      (d as unknown as Record<string, unknown>).script = "alert(1)";
    }),
    "text where a node takes none": mutate(documents.cardList, (d) => {
      d.nodes.push({ id: "x", component: "Divider", children: "<script>" });
    }),
  };

  it.each(Object.entries(hostile))("rejects %s", (_, input) => {
    expect(validators.full(input)).toBe(false);
    expect(validators.compact(input)).toBe(false);
  });

  it("leaves to the validator what a schema cannot say: cycles, dangling ids, nesting", () => {
    const cycle = mutate(documents.cardList, (d) => {
      d.nodes.find((n) => n.id === "p1-card")!.children = ["projects"];
    });
    expect(validators.full(cycle)).toBe(true);
  });

  it("refuses a document over the node limit", () => {
    const many = mutate(documents.cardList, (d) => {
      for (let i = 0; i < catalog.limits.maxNodes; i++)
        d.nodes.push({ id: `t${i}`, component: "Text", children: "x" });
    });
    expect(validators.compact(many)).toBe(false);
  });

  it("is small enough to hand to a model", () => {
    const defaults = createCatalog();
    const sizes = {
      full: size(documentSchema(defaults)),
      compact: size(documentSchema(defaults, { compact: true })),
      patchFull: size(patchSchema(defaults)),
      patchCompact: size(patchSchema(defaults, { compact: true })),
      description: describeCatalog(defaults).length,
    };
    console.info(`schema sizes for ${DEFAULT_COMPONENTS.length} components (characters):`, sizes);
    expect(sizes.compact).toBeLessThan(sizes.full);
    // 34,000 until TimePicker came in, and Text, Button and Grid gained props (2026-12-31).
    expect(sizes.compact).toBeLessThan(36_000);
    expect(sizes.description).toBeLessThan(sizes.compact);
  });
});

describe("documentSchema: repeats, expressions, states", () => {
  const rich: GenDocumentInput = {
    version: "1.1",
    locale: "de",
    root: "page",
    nodes: [
      {
        id: "page",
        component: "Stack",
        children: ["row"],
        on: { submit: { action: "send-message" } },
      },
      {
        id: "row",
        component: "Text",
        each: { in: "/items", as: "item", key: "/id", empty: "none" },
        when: { op: "gt", args: [{ ref: "0/qty" }, 0] },
        loading: "/loading",
        error: { op: "if", args: [{ ref: "/failed" }, "Could not load.", null] },
        live: "polite",
        bind: {
          children: {
            op: "concat",
            args: [{ ref: "$item/name" }, ": ", { op: "formatNumber", args: [{ ref: "0/qty" }] }],
          },
        },
      },
      { id: "none", component: "Text", children: "Nothing." },
    ],
    data: { items: [] },
  };

  it("accepts each, when, loading, error, live and computed bindings", () => {
    expect(validateDocument(rich, catalog).errors).toEqual([]);
    for (const validate of Object.values(validators)) {
      expect(validate(rich), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    }
  });

  it("rejects what the validator refuses outright", () => {
    const bad = [
      (d: GenDocumentInput) => {
        (d.nodes[1] as unknown as Record<string, unknown>).each = { in: "items" };
      },
      (d: GenDocumentInput) => {
        (d.nodes[1] as unknown as Record<string, unknown>).when = { op: "eval", args: ["x"] };
      },
      (d: GenDocumentInput) => {
        (d.nodes[1] as unknown as Record<string, unknown>).live = "rude";
      },
      (d: GenDocumentInput) => {
        (d as unknown as Record<string, unknown>).version = "2.0";
      },
      (d: GenDocumentInput) => {
        (d.nodes[1] as unknown as Record<string, unknown>).bind = {
          children: { ref: "/__proto__" },
        };
      },
      (d: GenDocumentInput) => {
        (d.nodes[1] as unknown as Record<string, unknown>).each = { in: "/items", as: "Bad Name" };
      },
    ];
    for (const change of bad) {
      const input = mutate(rich, change);
      for (const validate of Object.values(validators)) expect(validate(input)).toBe(false);
    }
  });
});

describe("documentSchema: collections and dates", () => {
  const picked: GenDocumentInput = {
    version: "1.1",
    root: "page",
    nodes: [
      { id: "page", component: "Stack", children: ["due", "trip", "files"] },
      { id: "due", component: "DatePicker", props: { label: "Due", value: "2026-03-05" } },
      {
        id: "trip",
        component: "Calendar",
        props: { mode: "range", value: { start: "2026-03-02", end: "2026-03-04" } },
      },
      { id: "files", component: "TreeView", props: { label: "Files" }, children: ["docs"] },
      {
        id: "docs",
        component: "TreeView.item",
        props: { value: "docs", label: "Docs" },
        children: ["readme"],
      },
      { id: "readme", component: "TreeView.item", props: { value: "readme", label: "Readme" } },
    ],
  };

  it("accepts dates, date ranges and nested collection items", () => {
    expect(validateDocument(picked, catalog).errors).toEqual([]);
    for (const validate of Object.values(validators)) {
      expect(validate(picked), JSON.stringify(validate.errors?.slice(0, 3))).toBe(true);
    }
  });

  it("rejects a date not written YYYY-MM-DD and a range that is not { start, end }", () => {
    const props = (index: number) => (d: GenDocumentInput) =>
      (d.nodes[index] as unknown as { props: Record<string, unknown> }).props;
    const bad = [
      (d: GenDocumentInput) => {
        props(1)(d).value = "05.03.2026";
      },
      (d: GenDocumentInput) => {
        props(1)(d).value = "2026-13-01";
      },
      (d: GenDocumentInput) => {
        props(2)(d).value = { start: "2026-03-02" };
      },
      (d: GenDocumentInput) => {
        props(2)(d).value = { start: "2026-03-02", end: "2026-03-04", days: 2 };
      },
      (d: GenDocumentInput) => {
        props(4)(d).value = 7;
      },
    ];
    for (const change of bad) {
      const input = mutate(picked, change);
      expect(validateDocument(input, catalog).errors.length).toBeGreaterThan(0);
      for (const validate of Object.values(validators)) expect(validate(input)).toBe(false);
    }
  });
});

describe("patchSchema", () => {
  const one = compile(patchSchema(catalog));
  const list = compile(patchSchema(catalog, { list: true, compact: true }));

  it("accepts every kind of operation", () => {
    const ops = [
      { op: "add", node: { id: "t", component: "Text", children: "Hi" }, parent: "root" },
      { op: "set", id: "t", prop: "color", value: "muted" },
      { op: "text", id: "t", text: "Hello" },
      { op: "append", id: "t", text: " there" },
      { op: "child", id: "root", child: "t", index: 0 },
      { op: "remove", id: "t" },
      { op: "data", path: "/form/name", value: { first: "Ada" } },
      { op: "root", id: "root" },
      { op: "bind", id: "i", prop: "value", path: "/form/name" },
      { op: "on", id: "b", event: "press", action: "save-settings" },
      {
        op: "on",
        id: "b",
        event: "press",
        action: "open-project",
        params: { id: { ref: "0/id" } },
      },
      {
        op: "bind",
        id: "t",
        prop: "children",
        path: { op: "formatNumber", args: [{ ref: "/n" }] },
      },
      { op: "move", from: "/items/3", path: "/items/0" },
      { op: "field", id: "t", field: "each", value: { in: "/items", key: "/id" } },
      { op: "field", id: "t", field: "when", value: null },
    ];
    for (const op of ops) expect(one(op), `${op.op}: ${JSON.stringify(one.errors)}`).toBe(true);
    expect(list({ ops })).toBe(true);
  });

  it("rejects hostile operations", () => {
    for (const op of [
      { op: "eval", code: "alert(1)" },
      { op: "add", node: { id: "x", component: "Iframe" } },
      { op: "set", id: "t", prop: "onClick", value: "alert(1)" },
      { op: "data", path: "__proto__/x", value: 1 },
      { op: "on", id: "b", event: "press", action: "rm -rf" },
      { op: "add", node: { id: "constructor!", component: "Text" } },
      { op: "move", from: "/a", path: "/__proto__/x" },
      { op: "field", id: "t", field: "props", value: {} },
      { op: "bind", id: "t", prop: "children", path: { op: "eval", args: ["1"] } },
    ]) {
      expect(one(op), JSON.stringify(op)).toBe(false);
    }
  });
});

describe("describeCatalog", () => {
  it("lists every component, part and action, and the rules", () => {
    const text = describeCatalog(catalog);
    for (const name of catalog.components.keys()) expect(text).toContain(`- ${name}`);
    expect(text).toContain("Tabs.trigger (in Tabs.list)");
    expect(text).toContain(
      "- delete-account: Delete the account. no params. The user is asked to confirm first.",
    );
    expect(text).toContain("open-project: Open a project. params { id: string }");
    expect(text).toMatch(/No HTML, no scripts/);
  });
});
