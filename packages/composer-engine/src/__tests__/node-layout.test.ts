import { layoutStyle } from "@weiui/genui/layout";
import { describe, expect, it } from "vitest";
import { catalog } from "../catalog.js";
import {
  checkDocument,
  createDocument,
  type DesignNode,
  type Document,
  exportJson,
  importJson,
  readDocument,
} from "../document.js";
import {
  type Command,
  childrenOf,
  type Editor,
  edit,
  openEditor,
  refuse,
  starter,
} from "../editor.js";
import { exportCode } from "../export.js";
import { checkDesign, designJson } from "../file.js";
import { type PlanNode, renderPlan } from "../plan.js";
import { apply, COMMANDS, describe as describeCatalog, diff } from "../protocol.js";
import { templateDocument } from "../templates.js";

const run = (state: Editor, ...commands: Command[]) => commands.reduce(edit, state);
const get = (doc: Document, id: string): DesignNode => {
  const node = doc.nodes.find((item) => item.id === id);
  if (!node) throw new Error(`No node ${id}`);
  return node;
};
const at = (parent: string, index: number) => ({ parent, index });
/** The digest (a column Stack holding title, detail, updates, save) with a Grid of two buttons. */
function withGrid(): Editor {
  return run(
    openEditor(createDocument()),
    { type: "insert", component: "Grid", at: at("root", 4), id: "grid", props: { columns: 2 } },
    { type: "insert", component: "Button", at: at("grid", 0), id: "a", text: "A" },
    { type: "insert", component: "Button", at: at("grid", 1), id: "b", text: "B" },
  );
}
const layout = (id: string, value: Record<string, unknown> | null): Command =>
  ({ type: "layout", id, layout: value }) as Command;

describe("a design node's layout, as data", () => {
  const doc = (extra: Record<string, unknown>) => ({
    ...createDocument("en", "blank"),
    nodes: [
      { id: "root", component: "Stack", children: ["go"] },
      { id: "go", component: "Button", children: "Go", ...extra },
    ],
  });

  it("is kept through reading, the JSON and the design file", () => {
    const read = readDocument(doc({ layout: { width: "fill", maxWidth: 100 } }));
    expect(get(read, "go").layout).toEqual({ width: "fill", maxWidth: 100 });
    expect(get(importJson(exportJson(read)), "go").layout).toEqual({
      width: "fill",
      maxWidth: 100,
    });
    const file = checkDesign(JSON.parse(designJson({ name: "A", document: read })));
    expect(file.design && get(file.design.document, "go").layout).toEqual({
      width: "fill",
      maxWidth: 100,
    });
  });

  it("is refused with the node and the key when it is not a layout", () => {
    const { issues } = checkDocument(doc({ layout: { width: "12px" } }));
    expect(issues).toContainEqual(
      expect.objectContaining({
        code: "invalid-layout",
        nodeId: "go",
        path: "nodes.go.layout.width",
      }),
    );
  });

  it("is refused where its parent does not take it: span outside a Grid", () => {
    const { issues } = checkDocument(doc({ layout: { span: { columns: 2 } } }));
    expect(issues).toContainEqual(
      expect.objectContaining({
        code: "invalid-layout",
        nodeId: "go",
        path: "nodes.go.layout.span",
      }),
    );
  });
});

describe("the layout command", () => {
  it("writes a patch: keys given set, null ones removed, null for all of it removes it", () => {
    let state = run(withGrid(), layout("save", { width: "fill", maxWidth: 100 }));
    expect(get(state.doc, "save").layout).toEqual({ width: "fill", maxWidth: 100 });
    state = run(state, layout("save", { maxWidth: null, minWidth: "50%" }));
    expect(get(state.doc, "save").layout).toEqual({ width: "fill", minWidth: "50%" });
    state = run(state, layout("save", { width: null, minWidth: null }));
    expect("layout" in get(state.doc, "save")).toBe(false);
    state = run(state, layout("a", { span: { columns: 2 } }), layout("a", null));
    expect("layout" in get(state.doc, "a")).toBe(false);
  });

  it("changes nothing when the patch leaves the layout as it is", () => {
    const state = run(withGrid(), layout("save", { width: 40 }));
    expect(edit(state, layout("save", { width: 40 }))).toBe(state);
    expect(edit(state, layout("title", { height: null }))).toBe(state);
  });

  it("takes one step of the history", () => {
    const before = withGrid();
    const state = run(before, layout("a", { span: { columns: 2 } }));
    const undone = edit(state, { type: "undo" });
    expect(undone.doc).toBe(before.doc);
    expect(get(edit(undone, { type: "redo" }).doc, "a").layout).toEqual({ span: { columns: 2 } });
  });

  it("refuses what is not a length, saying the two ways to write one", () => {
    const issue = refuse(withGrid().doc, layout("save", { width: "12px" }));
    expect(issue).toMatchObject({ code: "invalid-layout", path: "layout.width", nodeId: "save" });
    expect(issue?.hint).toMatch(/spacing units/);
    expect(issue?.hint).toMatch(/"50%"/);
  });

  it("refuses a key no layout has, listing the keys", () => {
    const issue = refuse(withGrid().doc, layout("save", { widht: 4 }));
    expect(issue).toMatchObject({ code: "invalid-layout", path: "layout.widht" });
    expect(issue?.allowed).toContain("width");
    expect(issue?.allowed).toHaveLength(12);
    expect(issue?.allowed).not.toContain("alignItems");
  });

  it("refuses alignItems and justify, pointing to the prop of the container they are now", () => {
    const doc = withGrid().doc;
    const grid = refuse(doc, layout("grid", { padding: 4, justify: "center" }));
    expect(grid).toMatchObject({ code: "invalid-layout", path: "layout.justify", nodeId: "grid" });
    expect(grid?.message).toMatch(/^justify is not a layout key: .*a Grid .*justifyItems\.$/);
    expect(grid?.hint).toMatch(/^Write it as props\.justifyItems /);
    const stack = refuse(doc, layout("root", { justify: "between" }));
    expect(stack?.path).toBe("layout.justify");
    expect(stack?.hint).toMatch(/props\.justifyContent \("between" is "space-between"/);
    // Removing it is refused alike: there is none to remove, and the answer says where it went.
    const removed = refuse(doc, layout("root", { alignItems: null }));
    expect(removed?.path).toBe("layout.alignItems");
    expect(removed?.hint).toMatch(/^Write it as props\.alignItems /);
    const button = refuse(doc, layout("save", { alignItems: "center" }));
    expect(button?.message).toMatch(/Button lays out no children\.$/);
    // What a person or an agent writes instead: the container's prop.
    const moved = run(withGrid(), {
      type: "prop",
      id: "grid",
      key: "justifyItems",
      value: "center",
    });
    expect(get(moved.doc, "grid").props?.justifyItems).toBe("center");
    expect(get(moved.doc, "grid").layout).toBeUndefined();
  });

  it("checks the layout where the node is", () => {
    const doc = withGrid().doc;
    expect(refuse(doc, layout("save", { span: { columns: 2 } }))).toMatchObject({
      path: "layout.span",
      nodeId: "save",
    });
    expect(refuse(doc, layout("a", { span: { columns: 2 } }))).toBeUndefined();
    // padding is a flow container's: a Button holds no children to place.
    expect(refuse(doc, layout("save", { padding: 4 }))).toMatchObject({ path: "layout.padding" });
    expect(refuse(doc, layout("grid", { padding: 4 }))).toBeUndefined();
  });

  it("names a key the node keeps when the patch clashes with it", () => {
    const state = run(withGrid(), layout("save", { width: "fill" }));
    const issue = refuse(state.doc, layout("save", { align: "center" }));
    expect(issue).toMatchObject({ path: "layout.align" });
    expect(issue?.hint).toMatch(/It has width already: set it to null/);
  });

  it("refuses a layout on what has no box of its own", () => {
    const doc = openEditor(createDocument()).doc;
    const state = run(openEditor(doc), ...starter(doc, "Dialog", at("root", 0)));
    const content = state.doc.nodes.find((node) => node.component === "Dialog.content");
    expect(refuse(state.doc, layout(content?.id ?? "", { width: 40 }))).toMatchObject({
      path: "layout",
      code: "invalid-layout",
    });
  });
});

describe("a layout another command leaves wrong", () => {
  const spanned = () => run(withGrid(), layout("a", { span: { columns: 2 }, width: 40 }));

  it("loses span when the node moves out of its Grid, and the move undoes whole", () => {
    const before = spanned();
    const moved = run(before, { type: "move", id: "a", at: at("root", 0) });
    expect(get(moved.doc, "a").layout).toEqual({ width: 40 });
    expect(diff(before.doc, moved.doc)).toContainEqual({
      type: "layout",
      id: "a",
      before: { span: { columns: 2 }, width: 40 },
      after: { width: 40 },
    });
    expect(edit(moved, { type: "undo" }).doc).toBe(before.doc);
  });

  it("loses span wrapped into a Stack, and unwrapped out of its Grid", () => {
    const wrapped = run(spanned(), { type: "wrap", ids: ["a"], layout: "row", id: "row" });
    expect(get(wrapped.doc, "a").layout).toEqual({ width: 40 });
    const unwrapped = run(spanned(), { type: "unwrap", id: "grid" });
    expect(get(unwrapped.doc, "a").layout).toEqual({ width: 40 });
    expect(checkDocument(unwrapped.doc).issues).toEqual([]);
  });

  it("loses an align that pulls against fill once its parent turns", () => {
    let state = run(
      withGrid(),
      {
        type: "insert",
        component: "Stack",
        at: at("root", 0),
        id: "line",
        props: { direction: "row" },
      },
      { type: "insert", component: "Button", at: at("line", 0), id: "go", text: "Go" },
      layout("go", { width: "fill", align: "center" }),
    );
    expect(get(state.doc, "go").layout).toEqual({ width: "fill", align: "center" });
    state = run(state, { type: "prop", id: "line", key: "direction", value: "column" });
    expect(get(state.doc, "go").layout).toEqual({ width: "fill" });
  });

  it("is reported in what a batch changed", () => {
    const state = spanned();
    const result = apply(state, [{ type: "move", id: "a", at: { parent: "root", index: 0 } }]);
    expect(result.ok && result.changes).toContainEqual(
      expect.objectContaining({ type: "layout", id: "a", after: { width: 40 } }),
    );
  });
});

describe("the protocol", () => {
  it("applies a layout command and says what changed", () => {
    const result = apply(openEditor(createDocument()), [
      { type: "layout", id: "save", layout: { width: "fill" } },
    ]);
    expect(result.ok && result.changes).toEqual([
      { type: "layout", id: "save", after: { width: "fill" } },
    ]);
  });

  it("refuses a layout that is not an object or null", () => {
    const result = apply(openEditor(createDocument()), [
      { type: "layout", id: "save", layout: "fill" },
    ]);
    expect(!result.ok && result.issues[0]).toMatchObject({ path: "commands.0.layout" });
  });

  it("grafts nodes with their layout", () => {
    const result = apply(withGrid(), [
      {
        type: "graft",
        at: { parent: "grid", index: 0 },
        root: "c",
        nodes: [{ id: "c", component: "Button", children: "C", layout: { span: { rows: 2 } } }],
      },
    ]);
    expect(result.ok && get(result.editor.doc, "c").layout).toEqual({ span: { rows: 2 } });
  });

  it("documents the command, the two ways to write a length, and what takes a layout", () => {
    expect(COMMANDS.layout).toMatch(/0-480/);
    expect(COMMANDS.layout).toMatch(/"0%"-"100%"/);
    const described = describeCatalog(["Stack", "Grid", "Button", "Dialog.content"]);
    if (!described.ok) throw new Error("refused");
    expect(described.components.Stack).toMatchObject({ flow: "stack" });
    expect(described.components.Grid).toMatchObject({ flow: "grid" });
    expect(described.components.Button).not.toHaveProperty("flow");
    expect(described.components["Dialog.content"]).toHaveProperty("noLayout");
  });

  it("shows a container's alignment as prop commands that apply as written", () => {
    expect(COMMANDS.layout).not.toMatch(/alignItems \(|justify:/);
    const examples = [...COMMANDS.layout.matchAll(/\{ "type": "prop"[^}]*\}/g)].map(
      ([text]) => JSON.parse(text) as Command,
    );
    expect(examples.map((command) => command.type === "prop" && command.key)).toEqual([
      "alignItems",
      "justifyContent",
    ]);
    const state = run(withGrid(), {
      type: "insert",
      component: "Stack",
      at: at("root", 0),
      id: "row",
      props: { direction: "row" },
    });
    const result = apply(state, examples);
    expect(result.ok).toBe(true);
    if (result.ok)
      expect(get(result.editor.doc, "row").props).toMatchObject({
        alignItems: "center",
        justifyContent: "space-between",
      });
  });
});

describe("the render plan's style", () => {
  it("is layoutStyle's, for the parent the node is in, in its order", () => {
    const state = run(withGrid(), layout("save", { width: "fill", maxWidth: 100 }));
    const plan = renderPlan(state.doc);
    const save = plan.children.find(
      (child): child is PlanNode => typeof child === "object" && child.id === "save",
    );
    const expected = layoutStyle({ width: "fill", maxWidth: 100 }, "column");
    expect(save?.style).toEqual(expected);
    expect(Object.keys(save?.style ?? {})).toEqual(Object.keys(expected));
    expect(save?.style).toEqual({
      "align-self": "stretch",
      "max-inline-size": "calc(var(--wui-spacing-1) * 100)",
    });
  });

  it("places a positioned child against its parent", () => {
    const state = run(withGrid(), layout("b", { position: "absolute", inset: { top: 0, end: 2 } }));
    const plan = renderPlan(state.doc);
    const grid = plan.children.find(
      (child): child is PlanNode => typeof child === "object" && child.id === "grid",
    );
    expect(grid?.style).toEqual({ position: "relative" });
    expect((grid?.children[1] as PlanNode | undefined)?.style).toEqual({
      position: "absolute",
      "inset-block-start": "0",
      "inset-inline-end": "calc(var(--wui-spacing-1) * 2)",
    });
    expect(plan.style).toBeUndefined();
  });

  it("goes around a node whose component has no box that takes it", () => {
    const doc = openEditor(createDocument()).doc;
    let state = run(openEditor(doc), ...starter(doc, "Dialog", at("root", 0)));
    const dialog = childrenOf(get(state.doc, "root"))[0] ?? "";
    expect(catalog.Dialog.wrapper).toBe(true);
    expect(catalog.Button.wrapper).toBeUndefined();
    state = run(state, layout(dialog, { align: "center" }));
    const plan = renderPlan(state.doc).children[0] as PlanNode;
    expect(plan).toMatchObject({ wrapper: true, style: { "align-self": "center" } });
  });
});

describe("the exported code", () => {
  const filled = () => run(withGrid(), layout("save", { width: "fill", maxWidth: 100 }));

  it("writes React's layout as components' props, and refuses what none of them says", () => {
    const state = run(withGrid(), layout("save", { width: "fill" }));
    const code = exportCode(renderPlan(state.doc), "react");
    expect(code).not.toContain("style=");
    expect(code).toMatch(/<StackItem asChild alignSelf="stretch">\n\s*<Button>/);
    expect(() => exportCode(renderPlan(filled().doc), "react")).toThrow(
      /layout\.maxWidth has no component prop/,
    );
  });

  it("writes Vue's and Svelte's style attribute", () => {
    for (const target of ["vue", "svelte"] as const) {
      expect(exportCode(renderPlan(filled().doc), target)).toContain(
        '<Button style="align-self: stretch; max-inline-size: calc(var(--wui-spacing-1) * 100)">',
      );
    }
  });

  it("writes Elements' on the element that is the box", () => {
    const state = run(filled(), layout("grid", { padding: 2 }));
    const code = exportCode(renderPlan(state.doc), "elements");
    // A button's element holds its own <button>: that is the box, the element around it none.
    expect(code).toMatch(
      /<wui-button style="display: contents">\s*<button[^>]* style="align-self: stretch; max-inline-size: calc\(var\(--wui-spacing-1\) \* 100\)"/,
    );
    expect(code).toMatch(/<wui-grid[^>]* style="padding: calc\(var\(--wui-spacing-1\) \* 2\)"/);
  });

  it("writes a div around a node whose component has no box that takes it", () => {
    const doc = openEditor(createDocument()).doc;
    let state = run(openEditor(doc), ...starter(doc, "Dialog", at("root", 0)));
    const dialog = childrenOf(get(state.doc, "root"))[0] ?? "";
    state = run(state, layout(dialog, { align: "center" }));
    const plan = renderPlan(state.doc);
    expect(exportCode(plan, "react")).toMatch(/<StackItem alignSelf="center">\n\s*<Dialog>/);
    expect(exportCode(plan, "vue")).toMatch(/<div style="align-self: center">\n\s*<Dialog>/);
    expect(exportCode(plan, "svelte")).toMatch(/<div style="align-self: center">\n\s*<Dialog>/);
    expect(exportCode(plan, "elements")).toMatch(/<div style="align-self: center">\s*<wui-dialog>/);
    // A part that holds its one Button: the div goes around the part, the Button's style on it.
    const trigger = childrenOf(get(state.doc, dialog))[0] ?? "";
    const button = childrenOf(get(state.doc, trigger))[0] ?? "";
    state = run(state, layout(trigger, { width: 40 }), layout(button, { minWidth: 10 }));
    const parts = renderPlan(state.doc);
    // React says a layout by props, and none says this width.
    expect(() => exportCode(parts, "react")).toThrow(/layout\.width has no component prop/);
    expect(exportCode(parts, "svelte")).toMatch(/<Button \{\.\.\.props\} style="min-inline-size:/);
    expect(exportCode(parts, "elements")).toMatch(
      /<div style="inline-size: [^"]+">\s*<button data-part="trigger" type="button" style="min-inline-size: [^"]+">/,
    );
  });

  it("refuses a style that is not one layoutStyle writes", () => {
    const plan: PlanNode = {
      family: "Stack",
      export: "Stack",
      props: {},
      children: [],
      style: { width: '1px" onload="x' },
    };
    // React's code has no style: what a node's layout says there are props.
    expect(exportCode(plan, "react")).not.toContain("onload");
    for (const target of ["vue", "svelte", "elements"] as const)
      expect(() => exportCode(plan, target)).toThrow(/Invalid style/);
  });
});

describe("the sign-in template", () => {
  it("gives its card a bounded width, centred", () => {
    for (const locale of ["en", "zh"] as const) {
      const doc = templateDocument("login", locale);
      const card = doc.nodes.find((node) => node.component === "Card");
      const around = doc.nodes.find(
        ({ children }) => Array.isArray(children) && children.includes(card?.id ?? ""),
      );
      expect(around).toMatchObject({
        component: "Container",
        props: { maxWidth: "400px", padding: "none" },
      });
      expect(checkDocument(doc).issues).toEqual([]);
    }
  });
});
