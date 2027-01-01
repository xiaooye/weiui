import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import Ajv2020 from "ajv/dist/2020";
import { describe, expect, it } from "vitest";
import { canonicalize } from "../canonical";
import { createCatalog } from "../catalog/catalog";
import { describeCatalog } from "../describe";
import type { GenDocumentInput, GenNodeInput } from "../format";
import {
  flowOf,
  type GenLayout,
  type LayoutFlow,
  layoutStyle,
  MOVED_TO_PROPS,
  validateLayout,
} from "../layout";
import { documentSchema, patchSchema } from "../schema";
import { createDocumentStream, createPatchStream } from "../stream";
import { validateDocument } from "../validate";

const plain = createCatalog();
const laid = createCatalog({ layout: true });

const doc = (nodes: GenNodeInput[]): GenDocumentInput => ({
  version: 1,
  root: nodes[0]?.id ?? "root",
  nodes,
});
const errorsOf = (nodes: GenNodeInput[], catalog = laid) =>
  validateDocument(doc(nodes), catalog).errors.map((error) => `${error.code} ${error.path}`);
const layoutOf = (nodes: GenNodeInput[], id: string, catalog = laid) =>
  validateDocument(doc(nodes), catalog).tree?.nodes.get(id)?.layout;

/** A Stack of `direction` holding one Text with `layout`. */
const inStack = (layout: unknown, direction = "column"): GenNodeInput[] => [
  { id: "root", component: "Stack", props: { direction }, children: ["t"] },
  { id: "t", component: "Text", children: "Hi", layout: layout as GenLayout },
];

describe("validateLayout", () => {
  it("keeps every key with a valid value", () => {
    const all = {
      width: "fill",
      height: 12,
      minWidth: 0,
      maxWidth: "100%",
      minHeight: "0%",
      maxHeight: 480,
      align: "center",
      padding: { top: 2, start: "5%" },
    };
    expect(validateLayout(all, { container: "stack" })).toEqual({ layout: all, problems: [] });
    const placed = { position: "absolute", inset: { top: 0, end: 4 }, layer: 10, width: "hug" };
    expect(validateLayout(placed)).toEqual({ layout: placed, problems: [] });
    expect(validateLayout({ span: { columns: 12, rows: 1 } }).layout).toEqual({
      span: { columns: 12, rows: 1 },
    });
    expect(validateLayout({ padding: 3 }, { container: "grid" }).layout).toEqual({ padding: 3 });
  });

  it("refuses lengths that are not whole spacing units or whole percentages", () => {
    for (const bad of [
      "16px",
      "1rem",
      "calc(1px + 2px)",
      "var(--x)",
      -1,
      481,
      1.5,
      "101%",
      "50.5%",
      "-5%",
      "%",
      "auto",
      null,
      true,
    ]) {
      const { layout, problems } = validateLayout({ width: bad, minHeight: bad });
      expect(layout, String(bad)).toBeUndefined();
      expect(problems.map((problem) => problem.path)).toEqual(["width", "minHeight"]);
    }
    expect(validateLayout({ minWidth: "fill" }).problems[0]?.path).toBe("minWidth");
  });

  it("refuses bad keywords, spans, layers and sides", () => {
    const { layout, problems } = validateLayout({
      align: "baseline",
      span: { columns: 13 },
      layer: 11,
      position: "fixed",
      left: 4,
    });
    expect(layout).toBeUndefined();
    expect(problems.map((problem) => problem.path)).toEqual([
      "align",
      "span",
      "layer",
      "position",
      "left",
    ]);
    expect(validateLayout({ span: { columns: 0 } }).layout).toBeUndefined();
    expect(validateLayout({ span: { cols: 2 } }).layout).toBeUndefined();
    const sides = validateLayout({ padding: { left: 2, top: "8px" } }, { container: "stack" });
    expect(sides.problems.map((problem) => problem.path)).toEqual(["padding.left", "padding.top"]);
    expect(validateLayout("wide").problems[0]?.path).toBe("");
  });

  it("refuses inset and layer in flow, and align and span out of it", () => {
    const inFlow = validateLayout({ inset: { top: 1 }, layer: 2, width: 4 });
    expect(inFlow.layout).toEqual({ width: 4 });
    expect(inFlow.problems.map((problem) => problem.path)).toEqual(["inset", "layer"]);
    const placed = validateLayout({ position: "absolute", align: "end", span: { columns: 2 } });
    expect(placed.layout).toEqual({ position: "absolute" });
    expect(placed.problems.map((problem) => problem.path)).toEqual(["align", "span"]);
  });

  it("refuses a container's padding on a component that is not a flow container", () => {
    const { layout, problems } = validateLayout({ padding: 2, width: 8 }, { component: "Text" });
    expect(layout).toEqual({ width: 8 });
    expect(problems.map((problem) => problem.path)).toEqual(["padding"]);
    expect(problems[0]?.message).toMatch(/Text is not a flow container/);
  });

  it("refuses alignItems and justify, naming the prop of the node's own container they are now", () => {
    const refused = (layout: object, options: Parameters<typeof validateLayout>[1]) =>
      validateLayout(layout, options).problems.map(({ path, message, hint }) => ({
        path,
        message,
        hint,
      }));
    const stack = refused({ alignItems: "center", justify: "between" }, { container: "stack" });
    expect(stack.map((problem) => problem.path)).toEqual(["alignItems", "justify"]);
    expect(stack[0]?.message).toMatch(/^alignItems is not a layout key: .*a Stack .*alignItems\.$/);
    expect(stack[0]?.hint).toMatch(
      /^Write it as props\.alignItems .*leave layout\.alignItems out\.$/,
    );
    expect(stack[1]?.message).toMatch(/prop justifyContent\.$/);
    expect(stack[1]?.hint).toMatch(
      /^Write it as props\.justifyContent \("between" is "space-between"/,
    );
    const grid = refused({ justify: "center" }, { container: "grid", component: "Grid" });
    expect(grid[0]?.message).toMatch(/a Grid .* its prop justifyItems\.$/);
    expect(grid[0]?.hint).toMatch(/^Write it as props\.justifyItems /);
    const text = refused({ alignItems: "center" }, { component: "Text" });
    expect(text[0]?.message).toMatch(/Text lays out no children\.$/);
    expect(text[0]?.hint).toMatch(/use layout\.align/);
    // What is left of the layout is kept.
    expect(validateLayout({ justify: "end", padding: 2 }, { container: "stack" }).layout).toEqual({
      padding: 2,
    });
  });

  it("refuses an alignment value the catalog narrows away, listing the ones it takes", () => {
    for (const [component, prop, value] of [
      ["Stack", "alignItems", "flex-start"],
      ["Stack", "justifyContent", "normal"],
      ["Grid", "justifyItems", "self-end"],
    ] as const) {
      const { errors } = validateDocument(
        doc([{ id: "root", component, props: { [prop]: value } }]),
        laid,
      );
      expect(errors.map((error) => `${error.code} ${error.path}`)).toEqual([
        `invalid-prop nodes.root.props.${prop}`,
      ]);
      const type = laid.components.get(component)?.props[prop]?.type;
      const allowed = type?.type === "string" ? (type.enum ?? []) : [];
      expect(allowed).not.toContain(value);
      expect(allowed.length).toBeGreaterThan(0);
      for (const each of allowed) expect(errors[0]?.hint, `${component}.${prop}`).toContain(each);
    }
  });

  it("names props Stack and Grid have, with the old values among theirs", () => {
    for (const [key, props] of Object.entries(MOVED_TO_PROPS)) {
      for (const [kind, prop] of Object.entries(props)) {
        const entry = laid.components.get(kind === "stack" ? "Stack" : "Grid");
        const type = entry?.props[prop]?.type;
        expect(type?.type, `${key} → ${kind}.${prop}`).toBe("string");
        const values = type?.type === "string" ? (type.enum ?? []) : [];
        for (const old of ["start", "center", "end"]) expect(values).toContain(old);
        if (key === "alignItems") expect(values).toContain("stretch");
      }
    }
    expect(laid.components.get("Stack")?.props.justifyContent?.type).toEqual(
      expect.objectContaining({ enum: expect.arrayContaining(["space-between"]) }),
    );
    expect(laid.components.get("Grid")?.props.justifyContent?.type).toEqual(
      expect.objectContaining({ enum: expect.arrayContaining(["space-between"]) }),
    );
  });

  it("refuses fill against an align on the same axis, and span outside a grid", () => {
    const cases: [LayoutFlow, GenLayout, string[]][] = [
      ["row", { height: "fill", align: "center" }, ["align"]],
      ["row", { width: "fill", align: "center" }, []],
      ["column", { width: "fill", align: "end" }, ["align"]],
      ["column", { height: "fill", align: "end" }, []],
      ["block", { width: "fill", align: "start" }, ["align"]],
      ["grid", { height: "fill", align: "start" }, ["align"]],
      ["grid", { width: "fill", align: "start", span: { columns: 2 } }, []],
      ["row", { height: "fill", align: "stretch" }, []],
      ["column", { span: { rows: 2 } }, ["span"]],
    ];
    for (const [parent, layout, refused] of cases) {
      const found = validateLayout(layout, { parent }).problems.map((problem) => problem.path);
      expect(found, `${parent} ${JSON.stringify(layout)}`).toEqual(refused);
    }
  });

  it("refuses any layout on what has no element of its own", () => {
    for (const component of ["Combobox.item", "Dialog.content", "Portal", "Popover.arrow"]) {
      const { layout, problems } = validateLayout({ width: 4 }, { component });
      expect(layout).toBeUndefined();
      expect(problems[0]?.message).toMatch(/takes no layout/);
    }
  });
});

describe("a document's layout", () => {
  it("is refused exactly as an unknown field without layout: true", () => {
    const nodes = inStack({ width: "fill" });
    const before = validateDocument(doc(nodes), plain).errors;
    expect(before).toEqual([
      expect.objectContaining({
        code: "invalid-document",
        path: "nodes.t.layout",
        message: '"layout" is not a field of a node.',
        hint: "A node has id, component, slot, when, each, props, bind, on, loading, error, live, children.",
      }),
    ]);
    expect(layoutOf(nodes, "t", plain)).toBeUndefined();
    expect(errorsOf(nodes)).toEqual([]);
    expect(layoutOf(nodes, "t")).toEqual({ width: "fill" });
  });

  it("reports each problem under the node, and keeps the rest", () => {
    const nodes = inStack({ width: "12px", height: 4, padding: 2 });
    expect(errorsOf(nodes)).toEqual([
      "invalid-layout nodes.t.layout.width",
      "invalid-layout nodes.t.layout.padding",
    ]);
    expect(layoutOf(nodes, "t")).toEqual({ height: 4 });
    expect(errorsOf([{ id: "root", component: "Stack", layout: { padding: 2 } }])).toEqual([]);
    // A document as a model writes it, with the key layouts had before.
    const written = { padding: 2, justify: "between" } as unknown as GenLayout;
    const moved = validateDocument(
      doc([{ id: "root", component: "Stack", layout: written }]),
      laid,
    );
    expect(moved.errors.map((error) => `${error.code} ${error.path}`)).toEqual([
      "invalid-layout nodes.root.layout.justify",
    ]);
    expect(moved.errors[0]?.hint).toMatch(/props\.justifyContent/);
    expect(moved.tree?.nodes.get("root")?.layout).toEqual({ padding: 2 });
  });

  it("checks a child against its parent's direction, the root against a block", () => {
    expect(errorsOf(inStack({ height: "fill", align: "center" }, "row"))).toEqual([
      "invalid-layout nodes.t.layout.align",
    ]);
    expect(layoutOf(inStack({ height: "fill", align: "center" }, "row"), "t")).toEqual({
      height: "fill",
    });
    expect(errorsOf(inStack({ height: "fill", align: "center" }))).toEqual([]);
    expect(errorsOf(inStack({ span: { columns: 2 } }))).toEqual([
      "invalid-layout nodes.t.layout.span",
    ]);
    const grid: GenNodeInput[] = [
      { id: "root", component: "Grid", props: { columns: 3 }, children: ["t"] },
      { id: "t", component: "Text", children: "Hi", layout: { span: { columns: 2 } } },
    ];
    expect(errorsOf(grid)).toEqual([]);
    expect(
      errorsOf([
        { id: "root", component: "Text", children: "x", layout: { width: "fill", align: "end" } },
      ]),
    ).toEqual(["invalid-layout nodes.root.layout.align"]);
  });

  it("names the component that has no element of its own", () => {
    const errors = validateDocument(
      doc([
        { id: "root", component: "Combobox", props: { label: "Pick" }, children: ["a"] },
        {
          id: "a",
          component: "Combobox.item",
          props: { value: "a", label: "A" },
          layout: { width: 4 },
        },
      ]),
      laid,
    ).errors;
    expect(errors).toEqual([
      expect.objectContaining({
        code: "invalid-layout",
        path: "nodes.a.layout",
        nodeId: "a",
        message: expect.stringContaining("Combobox.item takes no layout"),
      }),
    ]);
  });

  it("survives canonical form and a patch, and a patch sets it as a field", () => {
    const nodes = inStack({ width: "fill", height: 10 });
    const text = canonicalize(doc(nodes), laid);
    expect(text).toContain('"layout":{"height":10,"width":"fill"}');
    const stream = createPatchStream(laid, { initial: doc(nodes) });
    stream.apply({ op: "set", id: "t", prop: "size", value: null });
    expect(stream.getSnapshot().nodes.get("t")?.layout).toEqual({ width: "fill", height: 10 });
    stream.apply({ op: "field", id: "t", field: "layout", value: { width: 4 } });
    expect(stream.getSnapshot().nodes.get("t")?.layout).toEqual({ width: 4 });
    stream.apply({ op: "field", id: "t", field: "layout", value: null });
    expect(stream.getSnapshot().nodes.get("t")?.layout).toBeUndefined();
    expect(stream.getSnapshot().errors).toEqual([]);
    const refused = createPatchStream(plain, { initial: doc(inStack(undefined)) });
    refused.apply({ op: "field", id: "t", field: "layout", value: { width: 4 } });
    expect(refused.getSnapshot().errors.map((error) => error.path)).toContain("ops.0.field");
  });
});

/** Every property name a layout's CSS may hold: logical ones only. */
const PHYSICAL =
  /^(?:(?:min-|max-)?(?:width|height)|left|right|top|bottom|margin-(?:left|right|top|bottom)|padding-(?:left|right|top|bottom))$/;

describe("layoutStyle", () => {
  const unit = (n: number) => `calc(var(--wui-spacing-1) * ${n})`;

  it("writes lengths through the spacing token, 0 and percentages as written", () => {
    expect(layoutStyle({ width: 4, height: 0, maxWidth: "50%" }, "block")).toEqual({
      "inline-size": unit(4),
      "block-size": "0",
      "max-inline-size": "50%",
    });
  });

  it("resolves fill, hug and fixed sizes against a row", () => {
    expect(layoutStyle({ width: "fill" }, "row")).toEqual({
      flex: "1 1 0",
      "min-inline-size": "0",
    });
    expect(layoutStyle({ width: "fill" }, "row", { wrap: true })).toEqual({ flex: "1 1 auto" });
    expect(layoutStyle({ height: "fill" }, "row")).toEqual({ "align-self": "stretch" });
    expect(layoutStyle({ width: "hug" }, "row")).toEqual({
      "inline-size": "fit-content",
      flex: "none",
    });
    expect(layoutStyle({ width: 10, height: "hug" }, "row")).toEqual({
      "inline-size": unit(10),
      flex: "none",
      "block-size": "fit-content",
    });
  });

  it("resolves them against a column", () => {
    expect(layoutStyle({ height: "fill" }, "column")).toEqual({
      flex: "1 1 0",
      "min-block-size": "0",
    });
    expect(layoutStyle({ width: "fill" }, "column")).toEqual({ "align-self": "stretch" });
    expect(layoutStyle({ height: 6 }, "column")).toEqual({ "block-size": unit(6), flex: "none" });
    expect(layoutStyle({ height: "fill", minHeight: 20 }, "column")).toEqual({
      flex: "1 1 0",
      "min-block-size": unit(20),
    });
  });

  it("resolves them against a block and a grid", () => {
    expect(layoutStyle({ width: "fill", height: "fill" }, "block")).toEqual({
      "inline-size": "100%",
      "block-size": "100%",
    });
    expect(layoutStyle({ width: "fill", height: "fill" }, "grid")).toEqual({
      "justify-self": "stretch",
      "align-self": "stretch",
    });
    expect(layoutStyle({ width: "hug", span: { columns: 2, rows: 3 } }, "grid")).toEqual({
      "inline-size": "fit-content",
      "grid-column": "span 2",
      "grid-row": "span 3",
    });
    expect(layoutStyle({ span: { columns: 2 } }, "row")).toEqual({});
  });

  it("aligns itself: align-self in a flow, margins in a block, over what fill sets", () => {
    for (const parent of ["row", "column", "grid"] as const) {
      expect(layoutStyle({ align: "center" }, parent)).toEqual({ "align-self": "center" });
    }
    expect(layoutStyle({ width: "fill", align: "end" }, "column")).toEqual({ "align-self": "end" });
    expect(layoutStyle({ align: "center" }, "block")).toEqual({
      "margin-inline-start": "auto",
      "margin-inline-end": "auto",
    });
    expect(layoutStyle({ width: 8, align: "end" }, "block")).toEqual({
      "inline-size": unit(8),
      "margin-inline-start": "auto",
      "margin-inline-end": "0",
    });
  });

  it("places a positioned node against its parent, which becomes relative", () => {
    expect(
      layoutStyle(
        { position: "absolute", inset: { top: 0, start: "10%", end: 2 }, layer: 3, width: "fill" },
        "row",
      ),
    ).toEqual({
      position: "absolute",
      "inset-block-start": "0",
      "inset-inline-start": "10%",
      "inset-inline-end": unit(2),
      "z-index": "3",
      "inline-size": "100%",
    });
    expect(layoutStyle(undefined, "row", { absoluteChild: true })).toEqual({
      position: "relative",
    });
    expect(layoutStyle({ position: "absolute" }, "row", { absoluteChild: true })).toEqual({
      position: "absolute",
    });
  });

  it("pads a container, and leaves how it places its children to its props", () => {
    expect(layoutStyle({ padding: 4 }, "block")).toEqual({ padding: unit(4) });
    expect(layoutStyle({ padding: { top: 1, bottom: 2, start: 3, end: 4 } }, "block")).toEqual({
      "padding-block-start": unit(1),
      "padding-block-end": unit(2),
      "padding-inline-start": unit(3),
      "padding-inline-end": unit(4),
    });
  });

  it("writes logical properties only", () => {
    const everything: GenLayout[] = [
      { width: 1, height: 1, minWidth: 1, maxWidth: 1, minHeight: 1, maxHeight: 1, align: "end" },
      { width: "fill", height: "fill", align: "start", span: { columns: 1, rows: 1 } },
      { width: "hug", height: "hug", padding: { top: 1, bottom: 1, start: 1, end: 1 } },
      { position: "absolute", inset: { top: 1, bottom: 1, start: 1, end: 1 }, layer: 1 },
    ];
    for (const layout of everything) {
      for (const parent of ["row", "column", "grid", "block"] as const) {
        for (const name of Object.keys(layoutStyle(layout, parent, { absoluteChild: true }))) {
          expect(name).not.toMatch(PHYSICAL);
        }
      }
    }
  });

  it("reads a component's flow from its kind and props", () => {
    expect(flowOf("stack", {})).toEqual({ flow: "column", wrap: false });
    expect(flowOf("stack", { direction: "row", wrap: "wrap" })).toEqual({
      flow: "row",
      wrap: true,
    });
    // A reversed line runs on the same axis; it wraps unless it is `nowrap` (unset is `nowrap`).
    expect(flowOf("stack", { direction: "row-reverse" })).toBe(
      flowOf("stack", { direction: "row" }),
    );
    expect(flowOf("stack", { direction: "column-reverse", wrap: "wrap-reverse" })).toEqual({
      flow: "column",
      wrap: true,
    });
    expect(flowOf("stack", { direction: "row", wrap: "nowrap" })).toEqual({
      flow: "row",
      wrap: false,
    });
    // The boolean it once was is no value of the prop: it does not wrap.
    expect(flowOf("stack", { direction: "row", wrap: true }).wrap).toBe(false);
    expect(flowOf("grid", { direction: "row" })).toEqual({ flow: "grid", wrap: false });
    expect(flowOf(undefined, {})).toBe(flowOf(undefined, { direction: "row" }));
    expect(laid.components.get("Stack")?.flow).toBe("stack");
    expect(laid.components.get("Grid")?.flow).toBe("grid");
    expect(laid.components.get("Card")?.flow).toBeUndefined();
  });
});

describe("what a model is told", () => {
  it("states the field once in the prompt and the schema, and nothing without layout: true", () => {
    const prompt = describeCatalog(laid);
    expect(prompt.split('"layout" sizes and places a node').length - 1).toBe(1);
    expect(prompt).toContain('"live"?,"layout"?,"at"?,"show"?}');
    expect(prompt).toContain("On Stack, Grid only: padding");
    // How a container places its children is said once, by its props: never as a layout key.
    expect(prompt).toContain("how they place their children is their props");
    expect(prompt).not.toMatch(/alignItems start|justify start/);
    expect(describeCatalog(plain)).not.toMatch(/layout/i);

    for (const compact of [false, true]) {
      const text = JSON.stringify(documentSchema(laid, { compact }));
      expect(text.split('"layout":{"type":"object"').length - 1).toBe(1);
      expect(JSON.stringify(documentSchema(plain, { compact }))).not.toContain("layout");
    }
    const schema = documentSchema(laid) as { $defs: Record<string, { properties: object }> };
    expect(schema.$defs.Text?.properties).toHaveProperty("layout", { $ref: "#/$defs/layout" });
    expect(schema.$defs.layout?.properties).not.toHaveProperty("alignItems");
    expect(schema.$defs.layout?.properties).not.toHaveProperty("justify");
    expect(JSON.stringify(patchSchema(laid))).toContain('"live","slot","layout","at","show"]');
    expect(JSON.stringify(patchSchema(plain))).not.toContain("layout");
  });

  it("gives a schema that accepts a document with layout and refuses CSS in it", () => {
    for (const compact of [false, true]) {
      const check = new Ajv2020({ strict: true, allErrors: true }).compile(
        documentSchema(laid, { compact }),
      );
      expect(check(doc(inStack({ width: "fill", maxWidth: "50%", height: 8 })))).toBe(true);
      expect(check(doc(inStack({ width: "16px" })))).toBe(false);
      expect(check(doc(inStack({ width: 4, float: "left" })))).toBe(false);
    }
  });

  it("arrives with a streamed document", () => {
    const stream = createDocumentStream(laid);
    const text = JSON.stringify(doc(inStack({ width: "fill", inset: { top: 1 } }, "row")));
    for (let at = 0; at < text.length; at += 7) stream.push(text.slice(at, at + 7));
    stream.end();
    const tree = stream.getSnapshot();
    expect(tree.nodes.get("t")?.layout).toEqual({ width: "fill" });
    expect(tree.errors.map((error) => error.path)).toEqual(["nodes.t.layout.inset"]);
  });

  it("leaves the default schema as it was", () => {
    const hash = (value: unknown) =>
      createHash("sha256").update(JSON.stringify(value)).digest("hex");
    expect(hash(documentSchema(createCatalog({ layout: false })))).toBe(
      hash(documentSchema(plain)),
    );
  });
});

describe("the entries", () => {
  const IMPORT =
    /\b(?:import|export)\b[^;]*?\bfrom\s*["'](\.[^"']*)["']|\bimport\s*["'](\.[^"']*)["']/g;
  const reach = (entry: string): string[] => {
    const seen = new Set<string>();
    const walk = (file: string): void => {
      if (seen.has(file)) return;
      seen.add(file);
      for (const match of readFileSync(file, "utf8").matchAll(IMPORT)) {
        const base = resolve(dirname(file), (match[1] ?? match[2]) as string);
        const next = [`${base}.ts`, `${base}.tsx`, resolve(base, "index.ts")].find(existsSync);
        if (next !== undefined) walk(next);
      }
    };
    walk(fileURLToPath(new URL(entry, import.meta.url)));
    return [...seen].map((file) => file.replaceAll("\\", "/").split("/src/").pop() as string);
  };

  it("keep layoutStyle off the root entry; the renderer and the layout entry have it", () => {
    const root = reach("../index.ts");
    expect(root).toContain("layout/rules.ts");
    expect(root).not.toContain("layout/style.ts");
    expect(root).not.toContain("layout/index.ts");
    const renderer = reach("../react/index.ts");
    expect(renderer.filter((file) => file.startsWith("layout/"))).toEqual([
      "layout/rules.ts",
      "layout/props.ts",
      "layout/style.ts",
    ]);
    expect(reach("../layout/index.ts").sort()).toEqual([
      "layout/index.ts",
      "layout/props.ts",
      "layout/rules.ts",
      "layout/style.ts",
    ]);
  });
});
