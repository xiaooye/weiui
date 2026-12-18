import { describe, expect, it } from "vitest";
import { createDocument, type Document, readDocument } from "../document.js";
import { type Box, dropAt, isDrag } from "../layout.js";

const box = (left: number, top: number, right: number, bottom: number): Box => ({
  left,
  top,
  right,
  bottom,
});
type Spec = [id: string, component: string, children?: string[]];
function docOf(specs: Spec[]): Document {
  const nodes = specs.map(([id, component, children]) => ({
    id,
    component,
    ...(children ? { children } : id === "root" ? { children: [] } : { children: id }),
  }));
  return readDocument({ ...createDocument("en", "blank"), nodes });
}
const column = docOf([
  ["root", "Stack", ["a", "b", "c"]],
  ["a", "Heading"],
  ["b", "Heading"],
  ["c", "Heading"],
]);
const columnBoxes = new Map([
  ["root", box(0, 0, 200, 300)],
  ["a", box(0, 0, 200, 100)],
  ["b", box(0, 100, 200, 200)],
  ["c", box(0, 200, 200, 300)],
]);
const rowBoxes = new Map([
  ["root", box(0, 0, 300, 50)],
  ["a", box(0, 0, 100, 50)],
  ["b", box(100, 0, 200, 50)],
  ["c", box(200, 0, 300, 50)],
]);

describe("dropAt in a column", () => {
  it("drops before the child whose upper half holds the point", () => {
    expect(dropAt(column, columnBoxes, { x: 50, y: 120 })).toEqual({ parent: "root", index: 1 });
    expect(dropAt(column, columnBoxes, { x: 50, y: 10 })).toEqual({ parent: "root", index: 0 });
  });

  it("drops last when the point is below every midpoint", () => {
    expect(dropAt(column, columnBoxes, { x: 50, y: 290 })).toEqual({ parent: "root", index: 3 });
  });

  it("finds nothing outside the root", () => {
    expect(dropAt(column, columnBoxes, { x: 500, y: 500 })).toBeUndefined();
  });

  it("drops into an empty container", () => {
    const empty = docOf([["root", "Stack", []]]);
    expect(dropAt(empty, new Map([["root", box(0, 0, 100, 100)]]), { x: 5, y: 5 })).toEqual({
      parent: "root",
      index: 0,
    });
  });

  it("returns nothing for a drop back where the node already is", () => {
    expect(dropAt(column, columnBoxes, { x: 50, y: 120 }, "b")).toBeUndefined();
    expect(dropAt(column, columnBoxes, { x: 50, y: 190 }, "b")).toBeUndefined();
  });

  it("returns a destination for a real move", () => {
    expect(dropAt(column, columnBoxes, { x: 50, y: 10 }, "b")).toEqual({
      parent: "root",
      index: 0,
    });
  });
});

describe("dropAt in a row", () => {
  it("reads a row off the boxes and uses the inline position", () => {
    expect(dropAt(column, rowBoxes, { x: 120, y: 25 })).toEqual({ parent: "root", index: 1 });
    expect(dropAt(column, rowBoxes, { x: 290, y: 25 })).toEqual({ parent: "root", index: 3 });
    expect(dropAt(column, rowBoxes, { x: 10, y: 25 })).toEqual({ parent: "root", index: 0 });
  });

  it("mirrors the inline position right to left", () => {
    const rtl = new Map([
      ["root", box(0, 0, 300, 50)],
      ["a", box(200, 0, 300, 50)],
      ["b", box(100, 0, 200, 50)],
      ["c", box(0, 0, 100, 50)],
    ]);
    expect(dropAt(column, rtl, { x: 270, y: 25 }, undefined, true)).toEqual({
      parent: "root",
      index: 0,
    });
    expect(dropAt(column, rtl, { x: 170, y: 25 }, undefined, true)).toEqual({
      parent: "root",
      index: 1,
    });
    expect(dropAt(column, rtl, { x: 20, y: 25 }, undefined, true)).toEqual({
      parent: "root",
      index: 3,
    });
  });

  it("keeps a point on a wrapped row's second line to that line", () => {
    const wrapped = new Map([
      ["root", box(0, 0, 200, 110)],
      ["a", box(0, 0, 100, 50)],
      ["b", box(100, 0, 200, 50)],
      ["c", box(0, 60, 100, 110)],
    ]);
    expect(dropAt(column, wrapped, { x: 10, y: 80 })).toEqual({ parent: "root", index: 2 });
    expect(dropAt(column, wrapped, { x: 90, y: 80 })).toEqual({ parent: "root", index: 3 });
  });

  it("ends the first line of a wrapped row before the next line's first child", () => {
    const wrapped = new Map([
      ["root", box(0, 0, 200, 110)],
      ["a", box(0, 0, 100, 50)],
      ["b", box(100, 0, 200, 50)],
      ["c", box(0, 60, 100, 110)],
    ]);
    expect(dropAt(column, wrapped, { x: 190, y: 25 })).toEqual({ parent: "root", index: 2 });
  });
});

describe("dropAt with nested containers", () => {
  const nested = docOf([
    ["root", "Stack", ["top", "inner", "bottom"]],
    ["top", "Heading"],
    ["inner", "Stack", ["leaf"]],
    ["leaf", "Heading"],
    ["bottom", "Heading"],
  ]);
  const boxes = new Map([
    ["root", box(0, 0, 200, 400)],
    ["top", box(0, 0, 200, 100)],
    ["inner", box(0, 100, 200, 300)],
    ["leaf", box(0, 100, 200, 300)],
    ["bottom", box(0, 300, 200, 400)],
  ]);

  it("drops into the deepest container that holds the point", () => {
    expect(dropAt(nested, boxes, { x: 100, y: 120 })).toEqual({ parent: "inner", index: 0 });
    expect(dropAt(nested, boxes, { x: 100, y: 290 })).toEqual({ parent: "inner", index: 1 });
  });

  it("drops beside a container, not in it, within 8px of its edge", () => {
    expect(dropAt(nested, boxes, { x: 100, y: 105 })).toEqual({ parent: "root", index: 1 });
    expect(dropAt(nested, boxes, { x: 100, y: 295 })).toEqual({ parent: "root", index: 2 });
  });

  it("does not drop a node into itself: a point inside it is a drop beside it, where it is", () => {
    expect(dropAt(nested, boxes, { x: 100, y: 200 }, "inner")).toBeUndefined();
    expect(dropAt(nested, boxes, { x: 100, y: 10 }, "inner")).toEqual({ parent: "root", index: 0 });
  });

  it("does not need a box for every child", () => {
    const partial = new Map(boxes);
    partial.delete("inner");
    partial.delete("leaf");
    expect(dropAt(nested, partial, { x: 100, y: 390 })).toEqual({ parent: "root", index: 3 });
    expect(dropAt(nested, partial, { x: 100, y: 310 })).toEqual({ parent: "root", index: 2 });
  });
});

describe("dropAt when the parent does not take the component", () => {
  const alert = docOf([
    ["root", "Stack", ["note"]],
    ["note", "Alert", ["badge"]],
    ["badge", "Badge"],
  ]);
  const boxes = new Map([
    ["root", box(0, 0, 200, 200)],
    ["note", box(0, 0, 200, 100)],
    ["badge", box(10, 10, 60, 40)],
  ]);

  it("falls to the container around when the one under the point refuses", () => {
    expect(dropAt(alert, boxes, { x: 100, y: 80 }, undefined, false, "Card")).toEqual({
      parent: "root",
      index: 1,
    });
  });

  it("drops into the container when it takes the component", () => {
    expect(dropAt(alert, boxes, { x: 100, y: 80 }, undefined, false, "Badge")).toEqual({
      parent: "note",
      index: 1,
    });
  });

  it("takes a component the container holds only in a slot", () => {
    expect(dropAt(alert, boxes, { x: 100, y: 80 }, undefined, false, "Button")).toEqual({
      parent: "note",
      index: 1,
    });
  });
});

describe("isDrag", () => {
  it("is false for a movement of 4px or less", () => {
    expect(isDrag({ x: 0, y: 0 }, { x: 0, y: 0 })).toBe(false);
    expect(isDrag({ x: 0, y: 0 }, { x: 4, y: 0 })).toBe(false);
  });

  it("is true past 4px, along either axis or both", () => {
    expect(isDrag({ x: 0, y: 0 }, { x: 5, y: 0 })).toBe(true);
    expect(isDrag({ x: 0, y: 0 }, { x: 0, y: -5 })).toBe(true);
    expect(isDrag({ x: 0, y: 0 }, { x: 3, y: 4 })).toBe(true);
  });
});
