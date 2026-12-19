import {
  apply,
  catalog,
  childrenOf,
  createDocument,
  type DesignNode,
  type Document,
  edit,
  openEditor,
} from "@weiui/composer-engine";
import { describe, expect, it } from "vitest";
import {
  barControlOf,
  flowPatch,
  freePatch,
  issueKey,
  lengthFromPixels,
  lengthOf,
  lengthParts,
  PAD_PLACES,
  padCellOf,
  padExtrasOf,
  padKeysOf,
  padValues,
  pixelsOf,
  propCommands,
  rearrange,
  reversedOf,
  sizeModeOf,
  wrapToggleOf,
} from "../layout-model";

/** A column with a row of two buttons in it, the row with a layout of its own. */
function nested(): Document {
  return {
    ...createDocument("en"),
    nodes: [
      { id: "root", component: "Stack", props: { gap: 4 }, children: ["box", "save"] },
      {
        id: "box",
        component: "Stack",
        props: { gap: 2, direction: "row", justifyContent: "space-between" },
        children: ["a", "b"],
        layout: { padding: 2, width: "fill" },
      },
      { id: "a", component: "Button", children: "A" },
      { id: "b", component: "Button", children: "B" },
      { id: "save", component: "Button", children: "Save" },
    ],
  };
}

describe("lengths", () => {
  it("reads a size as its mode", () => {
    expect(sizeModeOf(undefined)).toBeUndefined();
    expect(sizeModeOf("hug")).toBe("hug");
    expect(sizeModeOf("fill")).toBe("fill");
    expect(sizeModeOf(12)).toBe("fixed");
    expect(sizeModeOf("50%")).toBe("fixed");
  });

  it("splits a length into its input's text and unit, and back", () => {
    expect(lengthParts(16)).toEqual({ amount: "16", unit: "units" });
    expect(lengthParts("40%")).toEqual({ amount: "40", unit: "percent" });
    expect(lengthParts(undefined)).toEqual({ amount: "", unit: "units" });
    expect(lengthOf("16", "units")).toBe(16);
    expect(lengthOf(" 40 ", "percent")).toBe("40%");
    expect(lengthOf("  ", "units")).toBeNull();
    // Not checked here: the engine refuses what is not a length.
    expect(lengthOf("2.5", "units")).toBe(2.5);
  });

  it("shows units in pixels at the default spacing", () => {
    expect(pixelsOf(16)).toBe(64);
    expect(pixelsOf(3, 5)).toBe(15);
  });

  it("measures pixels as whole units, or a percentage past the most units", () => {
    expect(lengthFromPixels(64, 4, 400)).toBe(16);
    expect(lengthFromPixels(-8, 4, 400)).toBe(0);
    expect(lengthFromPixels(2400, 4, 3000)).toBe("80%");
    expect(lengthFromPixels(4000, 4, 3000)).toBe("100%");
  });
});

describe("placing a node freely where it is", () => {
  const parent = { left: 100, top: 40, right: 500, bottom: 440 };
  const child = { left: 132, top: 72, right: 220, bottom: 104 };

  it("measures inset from the parent with the zoom taken out", () => {
    // In a grid, its cell gives it both sizes: they are fixed at what they are drawn at.
    expect(
      freePatch(child, parent, { zoom: 2, unit: 4, rtl: false }, undefined, { flow: "grid" }),
    ).toEqual({
      position: "absolute",
      inset: { top: 4, start: 4 },
      align: null,
      span: null,
      width: 11,
      height: 4,
    });
  });

  it("fixes only the sizes its parent gives it", () => {
    const measure = { zoom: 2, unit: 4, rtl: false };
    const sizes = (
      layout: Parameters<typeof freePatch>[3],
      inParent: Parameters<typeof freePatch>[4],
    ) => {
      const patch = freePatch(child, parent, measure, layout, inParent) as Record<string, unknown>;
      return { width: patch.width, height: patch.height };
    };
    // A button with no size of its own: stretched across a column, its content's along it.
    expect(sizes(undefined, { flow: "column" })).toEqual({ width: 11, height: undefined });
    expect(sizes(undefined, { flow: "row" })).toEqual({ width: undefined, height: 4 });
    // Its parent aligns it: nothing stretches it, nothing is fixed.
    expect(sizes(undefined, { flow: "row", props: { alignItems: "center" } })).toEqual({
      width: undefined,
      height: undefined,
    });
    expect(sizes({ align: "start" }, { flow: "column" })).toEqual({
      width: undefined,
      height: undefined,
    });
    // `fill` along the line is the parent's too; in a block only `fill` is.
    expect(sizes({ height: "fill" }, { flow: "column" })).toEqual({ width: 11, height: 4 });
    expect(sizes(undefined, { flow: "block" })).toEqual({ width: undefined, height: undefined });
    expect(sizes({ width: "fill" }, { flow: "block" })).toEqual({ width: 11, height: undefined });
    // In a grid that places its children along the row, its width is its own.
    expect(sizes(undefined, { flow: "grid", props: { justifyItems: "start" } })).toEqual({
      width: undefined,
      height: 4,
    });
  });

  it("measures start from the right in a right-to-left design, inside the borders", () => {
    const patch = freePatch(
      child,
      parent,
      { zoom: 2, unit: 4, rtl: true, border: { top: 4, left: 0, right: 8 } },
      { width: "hug", height: 10, align: "center" },
      { flow: "grid" },
    );
    // (500 − 220) / 2 − 8 = 132 px = 33 units; (72 − 40) / 2 − 4 = 12 px = 3 units.
    expect(patch).toEqual({
      position: "absolute",
      inset: { top: 3, start: 33 },
      align: null,
      span: null,
    });
  });

  it("puts it back in flow by removing what placed it", () => {
    expect(flowPatch).toEqual({ position: null, inset: null, layer: null });
  });
});

describe("the alignment pad", () => {
  const stack = (direction: string, more: Record<string, string> = {}): DesignNode => ({
    id: "box",
    component: "Stack",
    props: { direction, ...more },
    children: [],
  });
  const grid: DesignNode = { id: "box", component: "Grid", props: { columns: 2 }, children: [] };
  const cells = PAD_PLACES.flatMap((row) => PAD_PLACES.map((column) => ({ row, column })));

  // A cell is where the children are drawn: inline start to end, top to bottom. The values are
  // CSS box alignment's `start` and `end`, the writing mode's edges, which `-reverse` does not
  // turn around (unlike `flex-start`): a reversed row is mapped as a row is. Right to left, the
  // pad itself is drawn right to left, so its inline start is the right there too.
  it.each([
    ["row", "justifyContent", "alignItems"],
    ["row-reverse", "justifyContent", "alignItems"],
    ["column", "alignItems", "justifyContent"],
    ["column-reverse", "alignItems", "justifyContent"],
  ])("maps each of the nine cells of a %s to its props", (direction, inline, block) => {
    const keys = padKeysOf(stack(direction));
    expect(keys).toEqual({ inline, block });
    if (!keys) return;
    for (const { row, column } of cells) {
      const values = padValues(keys, row, column);
      expect(values).toEqual({ [inline]: column, [block]: row });
      expect(padCellOf(keys, values)).toEqual({ row, column });
    }
  });

  it("maps each of the nine cells of a grid to where each child sits in its cell", () => {
    const keys = padKeysOf(grid);
    expect(keys).toEqual({ inline: "justifyItems", block: "alignItems" });
    if (!keys) return;
    for (const { row, column } of cells) {
      expect(padValues(keys, row, column)).toEqual({ justifyItems: column, alignItems: row });
      expect(padCellOf(keys, padValues(keys, row, column))).toEqual({ row, column });
    }
    expect(padKeysOf({ id: "b", component: "Button", children: "B" })).toBeUndefined();
  });

  it("finds no cell for what the pad has no cell for", () => {
    const keys = { inline: "justifyContent", block: "alignItems" };
    expect(padCellOf(keys, { alignItems: "stretch", justifyContent: "start" })).toBeUndefined();
    expect(
      padCellOf(keys, { justifyContent: "space-between", alignItems: "start" }),
    ).toBeUndefined();
    expect(padCellOf(keys, undefined)).toBeUndefined();
  });

  it("offers the values it has no cell for, read from the catalog, on the props that take them", () => {
    const stackKeys = padKeysOf(stack("row"));
    const gridKeys = padKeysOf(grid);
    if (!stackKeys || !gridKeys) throw new Error("no pad");
    expect(padExtrasOf("Stack", stackKeys)).toEqual([
      { value: "space-between", keys: ["justifyContent"] },
      { value: "space-around", keys: ["justifyContent"] },
      { value: "space-evenly", keys: ["justifyContent"] },
      { value: "stretch", keys: ["alignItems"] },
      { value: "baseline", keys: ["alignItems"] },
    ]);
    // A grid's columns share the width out evenly: nothing to distribute; both stretch.
    expect(padExtrasOf("Grid", gridKeys)).toEqual([
      { value: "stretch", keys: ["justifyItems", "alignItems"] },
      { value: "baseline", keys: ["alignItems"] },
    ]);
  });

  it("writes props as prop commands, leaving out what does not change", () => {
    const node = stack("row", { alignItems: "start" });
    expect(propCommands(node, { alignItems: "start", justifyContent: "space-between" })).toEqual([
      { type: "prop", id: "box", key: "justifyContent", value: "space-between" },
    ]);
    expect(propCommands(node, { alignItems: undefined })).toEqual([
      { type: "prop", id: "box", key: "alignItems" },
    ]);
  });

  it("toggles wrapping and the reverse direction from the props' values", () => {
    expect(wrapToggleOf(stack("row"))).toEqual({ on: false, next: "wrap" });
    expect(wrapToggleOf(stack("row", { wrap: "wrap-reverse" }))).toMatchObject({ on: true });
    expect(wrapToggleOf(grid)).toBeUndefined();
    expect(reversedOf(stack("row"))).toEqual({ on: false, next: "row-reverse" });
    expect(reversedOf(stack("column-reverse"))).toEqual({ on: true, next: "column" });
    expect(reversedOf({ id: "s", component: "Stack", children: [] })).toEqual({
      on: false,
      next: "column-reverse",
    });
    expect(reversedOf(grid)).toBeUndefined();
  });
});

describe("the bar's controls, from a prop's type", () => {
  it("reads toggles, closed lists and small ranges", () => {
    expect(barControlOf({ type: "boolean" })).toEqual({ kind: "toggle" });
    expect(barControlOf({ type: "string", enum: ["nowrap", "wrap", "reverse"] })).toEqual({
      kind: "choice",
      options: ["nowrap", "wrap", "reverse"],
    });
    expect(barControlOf({ type: "integer", minimum: 0, maximum: 3 })).toEqual({
      kind: "choice",
      options: [0, 1, 2, 3],
    });
    expect(barControlOf({ type: "string" })).toBeUndefined();
    expect(barControlOf({ type: "integer", minimum: 0 })).toBeUndefined();
  });

  it("has a control for every prop of every flow container in the catalog", () => {
    const containers = Object.values(catalog).filter((entry) => entry.flow !== undefined);
    expect(containers.length).toBeGreaterThan(0);
    for (const entry of containers)
      for (const field of entry.fields) expect(barControlOf(field.type)).toBeDefined();
  });
});

describe("turning a container into another", () => {
  it("turns a row into a column with its direction prop", () => {
    const found = rearrange(nested(), "box", "column");
    expect(found).toEqual({
      commands: [{ type: "prop", id: "box", key: "direction", value: "column" }],
      select: "box",
    });
  });

  it("keeps the children where the pad shows them when the axis turns", () => {
    const doc = nested();
    const box = doc.nodes.find((node) => node.id === "box");
    if (box) box.props = { direction: "row", justifyContent: "end", alignItems: "center" };
    // Middle end in a row: `justifyContent` end, `alignItems` center; in a column, the other way.
    expect(rearrange(doc, "box", "column")).toEqual({
      commands: [
        { type: "prop", id: "box", key: "direction", value: "column" },
        { type: "prop", id: "box", key: "justifyContent", value: "center" },
        { type: "prop", id: "box", key: "alignItems", value: "end" },
      ],
      select: "box",
    });
    const found = rearrange(doc, "box", "grid");
    if (!("commands" in found)) throw new Error("refused");
    expect(found.commands[0]).toMatchObject({
      props: { justifyItems: "end", alignItems: "center" },
    });
    expect(found.commands[0]).not.toMatchObject({ props: { justifyContent: expect.anything() } });
  });

  it("says nothing changes for the arrangement it has, or for a node that is no container", () => {
    expect(rearrange(nested(), "box", "row")).toEqual({ blocked: "same" });
    expect(rearrange(nested(), "save", "grid")).toEqual({ blocked: "unsupported" });
  });

  it("turns a stack into a grid in place: one command, one step of the history, the same id", () => {
    const doc = nested();
    const found = rearrange(doc, "box", "grid");
    if (!("commands" in found)) throw new Error("refused");
    expect(found.commands).toHaveLength(1);
    expect(found.select).toBe("box");
    const state = openEditor(doc);
    const result = apply(state, found.commands);
    if (!result.ok) throw new Error(result.issues[0]?.message);
    const next = result.editor.doc;
    const root = next.nodes.find((node) => node.id === "root");
    const grid = next.nodes.find((node) => node.id === "box");
    expect(root && childrenOf(root)).toEqual(["box", "save"]);
    expect(grid?.component).toBe(
      Object.values(catalog).find((entry) => entry.flow === "grid")?.name,
    );
    expect(grid && childrenOf(grid)).toEqual(["a", "b"]);
    expect(grid?.props).toEqual({ gap: 2, columns: 2 });
    // A grid's children sit in cells: "between" is GenUI's to refuse, and is left out.
    expect(grid?.layout).toEqual({ padding: 2, width: "fill" });
    expect(result.editor.past).toHaveLength(1);
    expect(result.changes).toContainEqual({
      type: "replaced",
      id: "box",
      before: "Stack",
      after: grid?.component,
    });
    expect(edit(result.editor, { type: "undo" }).doc).toEqual(state.doc);
  });

  it("turns a grid back into a row, and the root too", () => {
    const doc = nested();
    const first = rearrange(doc, "box", "grid");
    if (!("commands" in first)) throw new Error("refused");
    const result = apply(openEditor(doc), first.commands);
    if (!result.ok) throw new Error("refused");
    const back = rearrange(result.editor.doc, "box", "row");
    if (!("commands" in back)) throw new Error("refused");
    const again = apply(result.editor, back.commands);
    if (!again.ok) throw new Error(again.issues[0]?.message);
    const row = again.editor.doc.nodes.find((node) => node.id === "box");
    expect(row?.props).toEqual({ gap: 2, direction: "row" });
    expect(row && childrenOf(row)).toEqual(["a", "b"]);
    const root = rearrange(doc, "root", "grid");
    if (!("commands" in root)) throw new Error("refused");
    const turned = apply(openEditor(doc), root.commands);
    if (!turned.ok) throw new Error(turned.issues[0]?.message);
    expect(turned.editor.doc.root).toBe("root");
    expect(turned.editor.doc.nodes.find((node) => node.id === "root")?.component).toBe("Grid");
  });
});

describe("refusals", () => {
  it("names the layout key an engine refusal is about", () => {
    expect(issueKey("layout.inset.top")).toBe("inset");
    expect(issueKey("layout.width")).toBe("width");
    expect(issueKey("layout")).toBe("");
  });
});
