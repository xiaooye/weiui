import {
  apply,
  type Box,
  type Command,
  childrenOf,
  createDocument,
  type Document,
  openEditor,
  refuse,
} from "@weiui/composer-engine";
import { describe, expect, it } from "vitest";
import {
  dropCommands,
  durationOf,
  enterNext,
  type Flow,
  flights,
  insertion,
  nodeOf,
  placeDrop,
  whyNot,
  wrapCommand,
} from "../model";

const box = (left: number, top: number, right: number, bottom: number): Box => ({
  left,
  top,
  right,
  bottom,
});
const at = (parent: string, index: number) => ({ parent, index });

/** A column root holding a title, a row of two buttons, a two-by-two grid, an empty column and
 * an alert, laid out as the boxes below say. */
function fixture(): Document {
  const commands: Command[] = [
    { type: "insert", component: "Heading", at: at("root", 0), id: "title", text: "Title" },
    {
      type: "insert",
      component: "Stack",
      at: at("root", 1),
      id: "row",
      props: { direction: "row" },
    },
    { type: "insert", component: "Button", at: at("row", 0), id: "a", text: "A" },
    { type: "insert", component: "Button", at: at("row", 1), id: "b", text: "B" },
    { type: "insert", component: "Grid", at: at("root", 2), id: "grid", props: { columns: 2 } },
    ...["c1", "c2", "c3", "c4"].map(
      (id, index): Command => ({
        type: "insert",
        component: "Button",
        at: at("grid", index),
        id,
        text: id,
      }),
    ),
    { type: "insert", component: "Stack", at: at("root", 3), id: "empty" },
  ];
  const result = apply(openEditor(createDocument("en", "blank")), commands);
  if (!result.ok) throw new Error(JSON.stringify(result.issues));
  return result.editor.doc;
}
const boxes = new Map<string, Box>([
  ["root", box(0, 0, 400, 600)],
  ["title", box(0, 0, 400, 40)],
  ["row", box(0, 46, 400, 106)],
  ["a", box(0, 50, 100, 100)],
  ["b", box(110, 50, 210, 100)],
  ["grid", box(0, 110, 400, 310)],
  ["c1", box(0, 110, 190, 200)],
  ["c2", box(200, 110, 390, 200)],
  ["c3", box(0, 210, 190, 300)],
  ["c4", box(200, 210, 390, 300)],
  ["empty", box(0, 320, 400, 364)],
]);
const flows = new Map<string, Flow>([
  ["root", "column"],
  ["row", "row"],
  ["grid", "grid"],
  ["empty", "column"],
]);
const adding = { adding: "Button" } as const;

describe("placeDrop", () => {
  it("takes the deepest container under the point, between the children it is between", () => {
    const found = placeDrop(fixture(), boxes, flows, { x: 105, y: 75 }, adding);
    expect(found.target?.container).toBe("row");
    expect(found.target?.placement).toMatchObject({ kind: "insert", at: at("row", 1) });
    const line =
      found.target?.placement.kind === "insert" ? found.target.placement.line : undefined;
    // A vertical line in the gap between a and b, as high as the row's line.
    expect(line).toEqual(box(103.5, 50, 106.5, 100));
  });

  it("puts a drop into an empty container", () => {
    const found = placeDrop(fixture(), boxes, flows, { x: 200, y: 340 }, adding);
    expect(found.target).toMatchObject({
      container: "empty",
      placement: { kind: "insert", at: at("empty", 0) },
    });
  });

  it("puts a drop in a grid into the cell under the point, along the row it is in", () => {
    const doc = fixture();
    expect(placeDrop(doc, boxes, flows, { x: 50, y: 250 }, adding).target?.placement).toMatchObject(
      { at: at("grid", 2) },
    );
    expect(
      placeDrop(doc, boxes, flows, { x: 300, y: 250 }, adding).target?.placement,
    ).toMatchObject({ at: at("grid", 4) });
    expect(
      placeDrop(doc, boxes, flows, { x: 300, y: 150 }, adding).target?.placement,
    ).toMatchObject({ at: at("grid", 2) });
  });

  it("near a nested container's edge, drops beside it in the container around it", () => {
    const found = placeDrop(fixture(), boxes, flows, { x: 200, y: 50 }, adding);
    expect(found.target).toMatchObject({
      container: "root",
      placement: { kind: "insert", at: at("root", 1) },
    });
  });

  it("on the left or right of a leaf in a column, makes a row with it", () => {
    const doc = fixture();
    const left = placeDrop(doc, boxes, flows, { x: 20, y: 20 }, adding).target;
    expect(left).toMatchObject({
      container: "root",
      placement: {
        kind: "beside",
        node: "title",
        layout: "row",
        side: 0,
        half: box(0, 0, 200, 40),
      },
    });
    const right = placeDrop(doc, boxes, flows, { x: 390, y: 20 }, adding).target;
    expect(right?.placement).toMatchObject({ kind: "beside", side: 1, half: box(200, 0, 400, 40) });
    // Right to left, the left edge is the row's end.
    const rtl = placeDrop(doc, boxes, flows, { x: 20, y: 20 }, adding, true).target;
    expect(rtl?.placement).toMatchObject({ kind: "beside", side: 1 });
    // The middle of a leaf is a slot in its parent, as before.
    expect(placeDrop(doc, boxes, flows, { x: 200, y: 10 }, adding).target?.placement).toMatchObject(
      { kind: "insert", at: at("root", 0) },
    );
  });

  it("reads measured boxes whose sides are getters, as a DOMRect's are", () => {
    class Rect {
      constructor(private readonly b: Box) {}
      get left() {
        return this.b.left;
      }
      get top() {
        return this.b.top;
      }
      get right() {
        return this.b.right;
      }
      get bottom() {
        return this.b.bottom;
      }
    }
    const measured = new Map([...boxes].map(([id, b]) => [id, new Rect(b) as Box]));
    const found = placeDrop(fixture(), measured, flows, { x: 20, y: 20 }, adding).target;
    expect(found?.placement).toMatchObject({ kind: "beside", half: box(0, 0, 200, 40) });
  });

  it("on the top or bottom of a leaf in a row, makes a column with it", () => {
    const found = placeDrop(fixture(), boxes, flows, { x: 150, y: 56 }, adding).target;
    expect(found).toMatchObject({
      container: "row",
      placement: {
        kind: "beside",
        node: "b",
        layout: "column",
        side: 0,
        half: box(110, 50, 210, 75),
      },
    });
  });

  it("leaves the dragged node and what it holds out of the targets", () => {
    const found = placeDrop(fixture(), boxes, flows, { x: 105, y: 75 }, { moving: "row" });
    expect(found.target?.container).toBe("root");
  });

  it("passes the engine's reason through when the container under the point refuses", () => {
    const doc = fixture();
    const part = { adding: "Tabs.trigger" } as const;
    const found = placeDrop(doc, boxes, flows, { x: 200, y: 340 }, part);
    expect(found.target).toBeUndefined();
    const issue = refuse(doc, {
      type: "insert",
      component: "Tabs.trigger",
      at: at("empty", 0),
    });
    expect(found.refused).toEqual({ id: "empty", issue });
    expect(whyNot(doc, "empty", part)).toEqual(issue);
  });
});

describe("insertion", () => {
  const kids = [
    { id: "k0", index: 0, rect: box(0, 0, 90, 40) },
    { id: "k1", index: 1, rect: box(100, 0, 190, 40) },
    { id: "k2", index: 2, rect: box(200, 0, 290, 40) },
    { id: "k3", index: 3, rect: box(0, 50, 90, 90) },
    { id: "k4", index: 4, rect: box(100, 50, 190, 90) },
  ];
  it("follows the visual line of a wrapping row", () => {
    expect(insertion(kids, 5, { x: 150, y: 70 }, "row", false)).toMatchObject({
      index: 5,
      line: box(188.5, 50, 191.5, 90),
    });
    expect(insertion(kids, 5, { x: 120, y: 70 }, "row", false).index).toBe(4);
    expect(insertion(kids, 5, { x: 250, y: 20 }, "row", false).index).toBe(3);
    const mirrored = [
      { id: "k0", index: 0, rect: box(200, 0, 290, 40) },
      { id: "k1", index: 1, rect: box(100, 0, 190, 40) },
      { id: "k2", index: 2, rect: box(0, 0, 90, 40) },
    ];
    expect(insertion(mirrored, 3, { x: 150, y: 20 }, "row", true).index).toBe(1);
  });
  it("draws a horizontal line in a column, midway between the children", () => {
    const column = [
      { id: "k0", index: 0, rect: box(0, 0, 100, 40) },
      { id: "k1", index: 1, rect: box(0, 60, 100, 100) },
    ];
    expect(insertion(column, 2, { x: 50, y: 45 }, "column", false)).toEqual({
      index: 1,
      line: box(0, 48.5, 100, 51.5),
      gaps: { previous: 10, next: 10 },
    });
    expect(insertion([], 0, { x: 0, y: 0 }, "column", false)).toEqual({ index: 0 });
  });
  it("counts the slot from the drawn order in a reversed row: the line and the index agree", () => {
    // row-reverse, left to right: k0 is drawn last (at the right), k2 first.
    const reversed = [
      { id: "k0", index: 0, rect: box(200, 0, 290, 40) },
      { id: "k1", index: 1, rect: box(100, 0, 190, 40) },
      { id: "k2", index: 2, rect: box(0, 0, 90, 40) },
    ];
    // Between k2 and k1 as drawn: after k1 in the document.
    expect(insertion(reversed, 3, { x: 95, y: 20 }, "row-reverse", false)).toMatchObject({
      index: 2,
      line: box(93.5, 0, 96.5, 40),
    });
    // Drawn first (the left) is the document's end; drawn last (the right), its start.
    expect(insertion(reversed, 3, { x: 10, y: 20 }, "row-reverse", false)).toMatchObject({
      index: 3,
      line: box(-1.5, 0, 1.5, 40),
    });
    expect(insertion(reversed, 3, { x: 285, y: 20 }, "row-reverse", false)).toMatchObject({
      index: 0,
      line: box(288.5, 0, 291.5, 40),
    });
    // Right to left, a reversed row is drawn from the left: k0 at the left.
    const mirrored = [...reversed].reverse().map((kid, i) => ({ ...kid, id: `k${i}`, index: i }));
    expect(insertion(mirrored, 3, { x: 195, y: 20 }, "row-reverse", true).index).toBe(2);
    expect(insertion(mirrored, 3, { x: 285, y: 20 }, "row-reverse", true).index).toBe(3);
  });

  it("counts the slot from the drawn order in a reversed column and a reversed wrapping row", () => {
    const column = [
      { id: "k0", index: 0, rect: box(0, 60, 100, 100) },
      { id: "k1", index: 1, rect: box(0, 0, 100, 40) },
    ];
    // Between them as drawn: between them in the document; above the top one (k1): the end.
    expect(insertion(column, 2, { x: 50, y: 45 }, "column-reverse", false)).toMatchObject({
      index: 1,
      line: box(0, 48.5, 100, 51.5),
    });
    expect(insertion(column, 2, { x: 50, y: 5 }, "column-reverse", false).index).toBe(2);
    expect(insertion(column, 2, { x: 50, y: 95 }, "column-reverse", false).index).toBe(0);
    // wrap-reverse: the first line is drawn at the bottom; the slot is still the one under the point.
    const lines = [
      { id: "k0", index: 0, rect: box(0, 50, 90, 90) },
      { id: "k1", index: 1, rect: box(100, 50, 190, 90) },
      { id: "k2", index: 2, rect: box(0, 0, 90, 40) },
    ];
    expect(insertion(lines, 3, { x: 95, y: 70 }, "row", false).index).toBe(1);
    expect(insertion(lines, 3, { x: 150, y: 20 }, "row", false).index).toBe(3);
    expect(insertion(lines, 3, { x: 10, y: 20 }, "row", false).index).toBe(2);
  });
});

describe("dropCommands", () => {
  it("beside a node: the wrap first, then the add, one batch that undoes at once", () => {
    const doc = fixture();
    const target = placeDrop(doc, boxes, flows, { x: 20, y: 20 }, adding).target;
    if (!target) throw new Error("no target");
    const commands = dropCommands(doc, target.placement, adding, [], "en");
    expect(commands[0]).toEqual({ type: "wrap", ids: ["title"], layout: "row", id: "n1" });
    const result = apply(openEditor(doc), commands);
    if (!result.ok) throw new Error(JSON.stringify(result.issues));
    const made = nodeOf(result.editor.doc, "n1");
    expect(made && childrenOf(made)).toEqual([
      commands[1]?.type === "insert" ? commands[1].id : "",
      "title",
    ]);
    expect(result.editor.past).toHaveLength(1);
  });

  it("moves the selection side by side, and makes a column above a node in a row", () => {
    const doc = fixture();
    const target = placeDrop(doc, boxes, flows, { x: 150, y: 56 }, { moving: "c1" }).target;
    if (!target) throw new Error("no target");
    const commands = dropCommands(doc, target.placement, { moving: "c1" }, ["c1", "c2"], "en");
    const result = apply(openEditor(doc), commands);
    if (!result.ok) throw new Error(JSON.stringify(result.issues));
    expect(childrenOf(nodeOf(result.editor.doc, "n1") as never)).toEqual(["c1", "c2", "b"]);
  });
});

describe("keyboard wraps", () => {
  it("wraps the top nodes of a selection, never the root", () => {
    const doc = fixture();
    expect(wrapCommand(doc, ["a", "row", "root"], "grid")).toEqual({
      type: "wrap",
      ids: ["row"],
      layout: "grid",
    });
    expect(wrapCommand(doc, ["root"], "row")).toBeUndefined();
  });
  it("moves into the next sibling container, at its start", () => {
    const doc = fixture();
    expect(enterNext(doc, ["title"])).toEqual([{ type: "move", id: "title", at: at("row", 0) }]);
    expect(enterNext(doc, ["empty"])).toBeUndefined();
  });
});

describe("flights", () => {
  const doc = fixture();
  it("moves each node from its old box, relative to its moving ancestor, in unzoomed pixels", () => {
    const before = new Map([
      ["row", box(0, 46, 400, 106)],
      ["a", box(0, 50, 100, 100)],
    ]);
    const after = new Map([
      ["row", box(0, 146, 400, 206)],
      ["a", box(20, 150, 120, 200)],
      ["title", box(0, 0, 400, 40)],
    ]);
    const { moves, entering } = flights(doc, before, after, { zoom: 2, reduced: false });
    expect(moves).toEqual([
      { id: "row", dx: 0, dy: -50 },
      { id: "a", dx: -10, dy: 0 },
    ]);
    expect(entering).toEqual(["title"]);
  });
  it("leaves out what did not move, what arrives inside an arrival, and everything when reduced", () => {
    const same = new Map([["row", box(0, 46, 400, 106)]]);
    const after = new Map([
      ["row", box(0, 46, 400, 106)],
      ["grid", box(0, 110, 400, 310)],
      ["c1", box(0, 110, 190, 200)],
    ]);
    expect(flights(doc, same, after, { zoom: 1, reduced: false })).toEqual({
      moves: [],
      entering: ["grid"],
    });
    expect(flights(doc, new Map(), after, { zoom: 1, reduced: true })).toEqual({
      moves: [],
      entering: [],
    });
  });
  it("reads duration tokens", () => {
    expect(durationOf("260ms")).toBe(260);
    expect(durationOf(" 0.4s")).toBe(400);
    expect(durationOf("")).toBe(0);
  });
});
