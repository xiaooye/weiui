import { describe, expect, it } from "vitest";
import { createCatalog } from "../catalog/catalog";
import type { GenDocumentInput, GenNodeInput } from "../format";
import { validateDocument } from "../validate";
import { catalog, documents } from "./fixtures/documents";

const doc = (
  nodes: GenNodeInput[],
  root = nodes[0]?.id ?? "root",
  data?: object,
): GenDocumentInput =>
  ({ version: 1, root, nodes, ...(data === undefined ? {} : { data }) }) as GenDocumentInput;

const codes = (input: unknown, mode: "strict" | "tolerant" = "tolerant") =>
  validateDocument(input, catalog, { mode }).errors.map((error) => error.code);

describe("validateDocument", () => {
  it.each(Object.entries(documents))("accepts the %s example in strict mode", (_, input) => {
    const result = validateDocument(input, catalog, { mode: "strict" });
    expect(result.errors).toEqual([]);
    expect(result.ok).toBe(true);
    expect(result.tree?.nodes.size).toBe(input.nodes.length);
  });

  it("never throws, whatever it is given", () => {
    for (const input of [
      null,
      1,
      "x",
      [],
      {},
      { nodes: {} },
      { version: 1, root: 3, nodes: [null, 1, []] },
    ]) {
      expect(() => validateDocument(input, catalog)).not.toThrow();
      expect(validateDocument(input, catalog).ok).toBe(false);
    }
  });

  it("names an unknown component, with the ones to use instead, and drops it", () => {
    const result = validateDocument(
      doc([
        { id: "root", component: "Stack", children: ["a", "b"] },
        { id: "a", component: "Marquee", children: "hi" },
        { id: "b", component: "Text", children: "kept" },
      ]),
      catalog,
    );
    const error = result.errors.find((e) => e.code === "unknown-component");
    expect(error).toMatchObject({ path: "nodes.a.component", nodeId: "a" });
    expect(error?.hint).toMatch(/Use one of: .*Stack/);
    expect(result.tree?.nodes.has("a")).toBe(false);
    expect(result.tree?.nodes.get("root")?.children).toEqual(["b"]);
    expect(validateDocument(result.tree, catalog).ok).toBe(false);
    expect(validateDocument(documents.cardList, catalog, { mode: "strict" }).tree).toBeDefined();
  });

  it("refuses props the catalog does not hold, events and markup among them", () => {
    const result = validateDocument(
      doc([
        {
          id: "root",
          component: "Button",
          props: {
            variant: "solid",
            onClick: "alert(1)",
            dangerouslySetInnerHTML: { __html: "<img src=x onerror=alert(1)>" } as never,
            style: "background:url(javascript:alert(1))",
            className: "x",
          },
          children: "Go",
        },
      ]),
      catalog,
    );
    expect(result.errors.map((e) => `${e.code} ${e.path}`)).toEqual([
      "unknown-prop nodes.root.props.onClick",
      "unknown-prop nodes.root.props.dangerouslySetInnerHTML",
      "unknown-prop nodes.root.props.style",
      "unknown-prop nodes.root.props.className",
    ]);
    expect(result.errors[0]?.hint).toMatch(/"on"/);
    expect(result.tree?.nodes.get("root")?.props).toEqual({ variant: "solid" });
  });

  it("checks types, enums and ranges, with what to write instead", () => {
    const result = validateDocument(
      doc([
        {
          id: "root",
          component: "Stack",
          props: { gap: 12, direction: "diagonal" },
          children: ["h"],
        },
        { id: "h", component: "Heading", props: { level: "2" }, children: "Title" },
      ]),
      catalog,
    );
    expect(result.errors.map((e) => e.path)).toEqual([
      "nodes.root.props.gap",
      "nodes.root.props.direction",
      "nodes.h.props.level",
    ]);
    expect(result.errors[1]?.hint).toBe(
      'Give one of "row", "row-reverse", "column", "column-reverse".',
    );
    expect(result.errors[2]?.hint).toBe("Give one of 1, 2, 3, 4, 5, 6.");
  });

  it("reports a missing required prop", () => {
    const result = validateDocument(doc([{ id: "root", component: "EmptyState" }]), catalog);
    expect(result.errors).toMatchObject([{ code: "missing-prop", path: "nodes.root.props.title" }]);
  });

  it("keeps parts in their parents and children where the parent takes them", () => {
    const result = validateDocument(
      doc([
        { id: "root", component: "Tabs", children: ["t", "list"] },
        { id: "t", component: "Tabs.trigger", props: { value: "a" }, children: "A" },
        { id: "list", component: "Tabs.list", children: [] },
      ]),
      catalog,
    );
    expect(result.errors[0]).toMatchObject({ code: "disallowed-child", nodeId: "root" });
    expect(result.errors[0]?.message).toBe("Tabs.trigger goes directly in Tabs.list, not in Tabs.");
    expect(result.tree?.nodes.get("root")?.children).toEqual(["list"]);

    expect(
      codes(
        doc([
          { id: "root", component: "Field", children: ["b"] },
          { id: "b", component: "Button", children: "x" },
        ]),
      ),
    ).toEqual(["disallowed-child", "unreachable"]);
    expect(codes(doc([{ id: "root", component: "Heading", children: ["x"] }]))).toEqual([
      "invalid-children",
    ]);
    expect(codes(doc([{ id: "root", component: "Card.header", children: [] }]))).toEqual([
      "disallowed-child",
    ]);
  });

  it("fills only declared slots, with what they accept", () => {
    const base = (slot: string, component: string): GenNodeInput[] => [
      { id: "root", component: "EmptyState", props: { title: "None" } },
      { id: "x", component, slot, children: "Add" },
    ];
    const ok = validateDocument(
      {
        ...doc(base("action", "Button")),
        nodes: [
          { ...base("action", "Button")[0]!, children: ["x"] } as GenNodeInput,
          base("action", "Button")[1]!,
        ],
      },
      catalog,
    );
    // EmptyState takes no children of its own: what fills its slot is listed among them.
    expect(ok.errors).toEqual([]);
    expect(ok.tree?.nodes.get("root")?.slots).toEqual({ action: ["x"] });
    const unslotted = validateDocument(
      doc([
        { id: "root", component: "EmptyState", props: { title: "None" }, children: ["x"] },
        { id: "x", component: "Button", children: "Add" },
      ]),
      catalog,
    );
    expect(unslotted.errors.map((e) => e.code)).toEqual(["disallowed-child", "unreachable"]);
    expect(unslotted.errors[0]?.hint).toBe(
      'EmptyState holds nodes only in its slots: give "x" "slot": "action".',
    );
    const alert = (slot: string, component: string) =>
      doc([
        { id: "root", component: "Alert", children: ["x"] },
        { id: "x", component, slot, children: "Act" },
      ]);
    expect(codes(alert("action", "Button"))).toEqual([]);
    expect(codes(alert("icon", "Button"))).toEqual(["unknown-slot", "unreachable"]);
    expect(codes(alert("action", "Badge"))).toEqual(["disallowed-child", "unreachable"]);
  });

  it("breaks cycles and refuses a second parent", () => {
    const cycle = validateDocument(
      doc([
        { id: "root", component: "Stack", children: ["a"] },
        { id: "a", component: "Stack", children: ["b"] },
        { id: "b", component: "Stack", children: ["a", "root"] },
      ]),
      catalog,
    );
    expect(cycle.errors.map((e) => e.code)).toEqual(["cycle", "cycle"]);
    expect(cycle.tree?.nodes.get("b")?.children).toEqual([]);
    expect(codes(doc([{ id: "root", component: "Stack", children: ["root"] }]))).toEqual(["cycle"]);
    expect(
      codes(
        doc([
          { id: "root", component: "Stack", children: ["a", "b"] },
          { id: "a", component: "Stack", children: ["c"] },
          { id: "b", component: "Stack", children: ["c"] },
          { id: "c", component: "Text", children: "shared" },
        ]),
      ),
    ).toEqual(["multiple-parents"]);
  });

  it("reports dangling ids, duplicate ids, a missing root", () => {
    expect(codes(doc([{ id: "root", component: "Stack", children: ["ghost"] }]))).toEqual([
      "dangling-child",
    ]);
    expect(
      codes(
        doc([
          { id: "root", component: "Stack", children: [] },
          { id: "root", component: "Text", children: "again" },
        ]),
      ),
    ).toEqual(["duplicate-id"]);
    expect(codes(doc([{ id: "a", component: "Stack" }], "nope"))).toEqual(["missing-root"]);
  });

  it("limits depth, children, strings and nodes", () => {
    const deep: GenNodeInput[] = Array.from({ length: 40 }, (_, i) => ({
      id: `s${i}`,
      component: "Stack",
      children: i < 39 ? [`s${i + 1}`] : [],
    }));
    expect(codes(doc(deep))).toContain("too-deep");
    expect(codes(doc([{ id: "root", component: "Text", children: "x".repeat(20_000) }]))).toEqual([
      "too-long",
    ]);
    expect(
      codes(doc([{ id: "root", component: "Badge", props: { color: "primary" }, children: "ok" }])),
    ).toEqual([]);
    expect(
      codes(doc([{ id: "root", component: "Input", props: { placeholder: "y".repeat(5000) } }])),
    ).toEqual(["too-long"]);
    const tight = createCatalog({ limits: { maxChildren: 2 } });
    const wide = validateDocument(
      doc([
        { id: "root", component: "Stack", children: ["a", "b", "c"] },
        { id: "a", component: "Text", children: "a" },
        { id: "b", component: "Text", children: "b" },
        { id: "c", component: "Text", children: "c" },
      ]),
      tight,
    );
    expect(wide.errors.map((e) => e.code)).toEqual(["too-many-children", "unreachable"]);
  });

  it("refuses a 100 000-node document at once", () => {
    const nodes: GenNodeInput[] = [{ id: "root", component: "Stack", children: [] }];
    for (let i = 0; i < 100_000; i++) nodes.push({ id: `n${i}`, component: "Text", children: "x" });
    const started = performance.now();
    const strict = validateDocument(doc(nodes), catalog, { mode: "strict" });
    expect(strict.ok).toBe(false);
    expect(strict.tree).toBeUndefined();
    expect(strict.errors.map((e) => e.code)).toEqual(["too-many-nodes"]);
    const tolerant = validateDocument(doc(nodes), catalog);
    expect(tolerant.errors[0]?.code).toBe("too-many-nodes");
    expect(performance.now() - started).toBeLessThan(2000);
  });
});

describe("untrusted strings and URLs", () => {
  const link = (href: string) =>
    doc([{ id: "root", component: "Link", props: { href }, children: "x" }]);

  it.each([
    "javascript:alert(1)",
    "JAVASCRIPT:alert(1)",
    " javascript:alert(1)",
    "java\tscript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox(1)",
    "/relative/path",
    "//evil.example/x",
    "https://user:password@example.com/",
    "file:///etc/passwd",
  ])("refuses the link %s", (href) => {
    const result = validateDocument(link(href), catalog);
    expect(result.errors.map((e) => e.code)).toEqual(["unsafe-url"]);
    expect(result.tree?.nodes.get("root")?.props.href).toBeUndefined();
  });

  it("keeps an absolute https link, normalized", () => {
    const result = validateDocument(link("https://EXAMPLE.com/a b"), catalog);
    expect(result.errors).toEqual([]);
    expect(result.tree?.nodes.get("root")?.props.href).toBe("https://example.com/a%20b");
  });

  it("loads no image unless the host allows it, and then only https", () => {
    const avatar = (src: string) =>
      doc([{ id: "root", component: "Avatar", props: { name: "Ada", src } }]);
    expect(codes(avatar("https://images.example/a.png"))).toEqual(["unsafe-url"]);
    const host = createCatalog({ allowImage: (url) => url.hostname === "images.example" });
    const ok = validateDocument(avatar("https://images.example/a.png"), host);
    expect(ok.errors).toEqual([]);
    expect(validateDocument(avatar("http://images.example/a.png"), host).errors[0]?.code).toBe(
      "unsafe-url",
    );
    expect(
      validateDocument(avatar("https://tracker.example/pixel?d=secret"), host).errors[0]?.code,
    ).toBe("unsafe-url");
  });

  it("treats markup in any string as text: nothing to refuse, nothing to run", () => {
    const payload = '<script>alert(1)</script><img src=x onerror="alert(1)">';
    const result = validateDocument(
      doc([
        { id: "root", component: "Stack", children: ["h", "i"] },
        { id: "h", component: "Heading", children: payload },
        { id: "i", component: "Input", props: { placeholder: payload, label: payload } },
      ]),
      catalog,
    );
    expect(result.errors).toEqual([]);
    expect(result.tree?.nodes.get("h")?.children).toBe(payload);
  });
});

describe("prototype pollution", () => {
  it("refuses __proto__, constructor and prototype as ids, keys and data paths", () => {
    const hostile = JSON.parse(`{
      "version": 1,
      "root": "root",
      "nodes": [
        { "id": "root", "component": "Stack", "children": ["__proto__", "constructor", "ok"], "__proto__": { "polluted": true } },
        { "id": "__proto__", "component": "Text", "children": "x" },
        { "id": "constructor", "component": "Text", "children": "x" },
        { "id": "ok", "component": "Input", "props": { "__proto__": { "polluted": true } }, "bind": { "value": "/__proto__/polluted" } }
      ],
      "data": { "__proto__": { "polluted": true }, "form": { "constructor": { "prototype": { "polluted": true } } } }
    }`);
    const result = validateDocument(hostile, catalog);
    const found = result.errors.map((e) => `${e.code} ${e.path}`);
    expect(found).toEqual(
      expect.arrayContaining([
        "invalid-document nodes.root.__proto__",
        "invalid-id nodes.1.id",
        "invalid-id nodes.2.id",
        "unsafe-key nodes.ok.props.__proto__",
        "invalid-binding nodes.ok.bind.value",
        "unsafe-key data.__proto__",
        "unsafe-key data.form.constructor",
      ]),
    );
    expect(result.tree?.data).toEqual({ form: {} });
    expect(({} as Record<string, unknown>).polluted).toBeUndefined();
    expect(Object.getPrototypeOf(result.tree?.data)).toBe(Object.prototype);
  });
});

describe("events", () => {
  const button = (on: unknown) =>
    doc([{ id: "root", component: "Button", children: "Go", on: on as GenNodeInput["on"] }]);

  it("takes only declared actions, never code", () => {
    expect(codes(button({ press: "alert(1)" }))).toEqual(["invalid-event"]);
    expect(codes(button({ press: { action: "eval", params: {} } }))).toEqual(["unknown-action"]);
    expect(codes(button({ click: { action: "save-settings" } }))).toEqual(["invalid-event"]);
    expect(codes(button({ press: { action: "save-settings", params: { x: 1 } } }))).toEqual([
      "invalid-params",
    ]);
    expect(codes(button({ press: { action: "open-project", params: { id: "q1" } } }))).toEqual([
      "invalid-params",
    ]);
    expect(
      codes(button({ press: { action: "open-project", params: { id: "p1", extra: true } } })),
    ).toEqual(["invalid-params"]);
    expect(codes(button({ press: { action: "open-project", params: { id: "p1" } } }))).toEqual([]);
    const heading = doc([
      {
        id: "root",
        component: "Heading",
        children: "x",
        on: { press: { action: "save-settings" } },
      },
    ]);
    expect(validateDocument(heading, catalog).errors[0]).toMatchObject({
      code: "invalid-event",
      hint: "Heading has no events.",
    });
  });
});
