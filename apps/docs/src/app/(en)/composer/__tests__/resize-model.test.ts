import type { Box } from "@weiui/composer-engine";
import type { GenLayout } from "@weiui/genui/layout";
import { describe, expect, it } from "vitest";
import {
  anchorOf,
  definiteSize,
  dragMove,
  dragResize,
  fillOffered,
  type Geometry,
  GRIP,
  HANDLES,
  handleTargets,
  type Link,
  outward,
  parentGives,
  placedIn,
  presetResize,
  REACH_IN,
  stepMove,
  stepResize,
  TARGET,
  type Target,
  toPercent,
  toUnits,
} from "../resize-model";

const box = (left: number, top: number, right: number, bottom: number): Box => ({
  left,
  top,
  right,
  bottom,
});

/** A 100 × 50 node at (40, 20) in a 400 × 300 parent, four pixels to the unit. */
function geometry(layout?: GenLayout, more: Partial<Geometry> = {}): Geometry {
  return {
    layout,
    rtl: false,
    box: box(40, 20, 140, 70),
    parent: box(0, 0, 400, 300),
    room: { width: 400, height: 300 },
    // In a column whose width is set and whose height is its content's.
    fills: { width: true, height: false },
    unit: 4,
    cross: "width",
    ...more,
  };
}

const free = (inset: GenLayout["inset"], extra: GenLayout = {}): GenLayout => ({
  position: "absolute",
  inset,
  ...extra,
});

describe("pixels as units and percentages", () => {
  it("rounds to whole units, 0–480", () => {
    expect(toUnits(240, 4)).toBe(60);
    expect(toUnits(241.9, 4)).toBe(60);
    expect(toUnits(-12, 4)).toBe(0);
    expect(toUnits(10_000, 4)).toBe(480);
    // A compact density's smaller unit.
    expect(toUnits(30, 3)).toBe(10);
  });

  it("rounds to whole percents of the parent, 0–100", () => {
    expect(toPercent(150, 300)).toBe("50%");
    expect(toPercent(400, 300)).toBe("100%");
    expect(toPercent(10, 0)).toBe("0%");
  });

  it("reads a box by its logical sides, mirrored right to left", () => {
    const parent = box(0, 0, 400, 300);
    expect(placedIn(box(40, 20, 140, 70), parent, false)).toMatchObject({ start: 40, end: 260 });
    expect(placedIn(box(40, 20, 140, 70), parent, true)).toMatchObject({ start: 260, end: 40 });
  });

  it("turns handles out of the node, mirrored right to left", () => {
    expect(outward("end", false)).toEqual({ x: 1, y: 0 });
    expect(outward("end", true)).toEqual({ x: -1, y: 0 });
    expect(outward("top-start", false)).toEqual({ x: -1, y: -1 });
    expect(anchorOf("bottom-start", true)).toEqual({ x: 1, y: 1 });
  });
});

describe("dragging a handle", () => {
  it("snaps the size to whole units", () => {
    const sized = dragResize(geometry(), "end", 41, 0, false);
    expect(sized.patch).toEqual({ width: 35 });
    expect(sized.width).toEqual({ kind: "units", units: 35, px: 140 });
    expect(sized.height).toBeUndefined();
  });

  it("measures in the design's pixels: the canvas divides the pointer by its zoom", () => {
    const zoom = 2;
    expect(dragResize(geometry(), "end", 82 / zoom, 0, false).patch).toEqual({ width: 35 });
  });

  it("fills when it comes within a unit of the room the parent gives", () => {
    const sized = dragResize(geometry(), "bottom-end", 297, 0, false);
    // The corner moved across only: its height is not written.
    expect(sized.patch).toEqual({ width: "fill" });
    expect(sized.snapped).toBe(true);
    // In flow, fill across the parent's axis leaves no room for an align that places it.
    const aligned = geometry({ align: "center" });
    expect(dragResize(aligned, "end", 300, 0, false).patch).toEqual({
      width: "fill",
      align: null,
    });
  });

  it("takes a percentage of the parent with the modifier held", () => {
    expect(dragResize(geometry(), "end", 100, 0, true).patch).toEqual({ width: "50%" });
    expect(dragResize(geometry(), "bottom", 0, 25, true).patch).toEqual({ height: "25%" });
  });

  it("only resizes a node in flow from its start or top", () => {
    expect(dragResize(geometry(), "top-start", -40, -8, false).patch).toEqual({
      width: 35,
      height: 15,
    });
  });

  it("keeps a placed node's opposite side where it is", () => {
    const placed = geometry(free({ top: 5, start: 10 }));
    expect(dragResize(placed, "start", -40, 0, false).patch).toEqual({
      width: 35,
      inset: { top: 5, start: 0 },
    });
    expect(dragResize(placed, "top", 0, -12, false).patch).toEqual({
      height: 16,
      inset: { top: 2, start: 10 },
    });
    // Its end and bottom move on their own.
    expect(dragResize(placed, "end", 40, 0, false).patch).toEqual({ width: 35 });
  });

  it("keeps a node held by its end there", () => {
    const held = geometry(free({ end: 65, top: 5 }));
    expect(dragResize(held, "start", -40, 0, false).patch).toEqual({ width: 35 });
    expect(dragResize(held, "end", 40, 0, false).patch).toEqual({
      width: 35,
      inset: { end: 55, top: 5 },
    });
  });

  it("mirrors right to left: the start edge is on the right", () => {
    // Drawn at 260–360 from the left: its start is 40 from the right.
    const rtl = geometry(free({ start: 10, top: 5 }), { rtl: true, box: box(260, 20, 360, 70) });
    expect(dragResize(rtl, "start", 40, 0, false).patch).toEqual({
      width: 35,
      inset: { start: 0, top: 5 },
    });
    expect(dragResize(rtl, "end", -40, 0, false).patch).toEqual({ width: 35 });
  });

  it("keeps a percentage inset a percentage", () => {
    const placed = geometry(free({ start: "10%", top: 5 }));
    expect(dragResize(placed, "start", -20, 0, false).patch).toEqual({
      width: 30,
      inset: { start: "5%", top: 5 },
    });
  });

  it("leaves out what it would not change", () => {
    expect(dragResize(geometry({ width: 25 }), "end", 1, 0, false).patch).toEqual({});
  });
});

describe("keys on a handle", () => {
  it("steps by a unit, or by a percent where the size is one", () => {
    expect(stepResize(geometry({ width: 10 }), "end", { x: 4, y: 0 }).patch).toEqual({
      width: 14,
    });
    expect(stepResize(geometry({ width: "50%" }), "end", { x: -1, y: 0 }).patch).toEqual({
      width: "49%",
    });
    // From the drawn size where it hugs: 100 × 50 px is 25 × 13 units.
    expect(stepResize(geometry(), "bottom-end", { x: 1, y: 1 }).patch).toEqual({
      width: 26,
      height: 14,
    });
    // An arrow across the handle's axis does nothing.
    expect(stepResize(geometry(), "end", { x: 0, y: 1 }).patch).toEqual({});
  });

  it("steps out of the node: the start arrow grows the start edge, mirrored right to left", () => {
    expect(stepResize(geometry(), "start", { x: -1, y: 0 }).patch).toEqual({ width: 26 });
    expect(stepResize(geometry(undefined, { rtl: true }), "start", { x: 1, y: 0 }).patch).toEqual({
      width: 26,
    });
  });

  it("hugs and fills the sizes a handle moves", () => {
    expect(presetResize(geometry(), "top-end", "hug").patch).toEqual({
      width: "hug",
      height: "hug",
    });
    const set = geometry(undefined, { fills: { width: true, height: true } });
    expect(presetResize(set, "bottom", "fill").patch).toEqual({ height: "fill" });
  });
});

describe("placing a node", () => {
  const siblings = [box(200, 210, 260, 250)];

  it("snaps to units on the sides it is held by", () => {
    const moved = dragMove({ geometry: geometry(free({ top: 5, start: 10 })), siblings }, 9, 2, 0);
    expect(moved.patch).toEqual({ inset: { top: 6, start: 12 } });
    expect(moved.guides).toEqual([]);
  });

  it("is caught by the parent's middle and draws the line", () => {
    // Its middle (90) moved by 108 is at 198, two pixels short of the parent's middle.
    const moved = dragMove(
      { geometry: geometry(free({ top: 5, start: 10 })), siblings: [] },
      108,
      0,
      6,
    );
    expect(moved.box.left).toBe(150);
    expect(moved.guides).toEqual([{ axis: "x", at: 200, from: 0, to: 300 }]);
    expect(moved.patch).toEqual({ inset: { top: 5, start: 38 } });
  });

  it("is caught by a sibling's edge", () => {
    // Its bottom (70) moved by 138 is at 208, two pixels above the sibling's top.
    const moved = dragMove(
      { geometry: geometry(free({ top: 5, start: 10 })), siblings },
      0,
      138,
      6,
    );
    expect(moved.box.bottom).toBe(210);
    expect(moved.guides).toEqual([{ axis: "y", at: 210, from: 40, to: 260 }]);
  });

  it("stays inside its parent", () => {
    const moved = dragMove(
      { geometry: geometry(free({ top: 5, start: 10 })), siblings: [] },
      1000,
      -1000,
      0,
    );
    expect(moved.patch).toEqual({ inset: { top: 0, start: 75 } });
  });

  it("keeps the sides it is held by", () => {
    const held = geometry(free({ end: 65, bottom: 58 }));
    expect(dragMove({ geometry: held, siblings: [] }, 20, -8, 0).patch).toEqual({
      inset: { end: 60, bottom: 60 },
    });
  });

  it("measures the start from the right, right to left", () => {
    const rtl = geometry(free({ start: 65, top: 5 }), { rtl: true });
    expect(dragMove({ geometry: rtl, siblings: [] }, -20, 0, 0).patch).toEqual({
      inset: { start: 70, top: 5 },
    });
  });
});

describe("placing a node with keys", () => {
  it("moves a unit or four on the sides it is held by", () => {
    const placed = geometry(free({ top: 5, start: 10 }));
    expect(stepMove(placed, { x: 1, y: 0 }).patch).toEqual({ inset: { top: 5, start: 11 } });
    expect(stepMove(placed, { x: 0, y: 4 }).patch).toEqual({ inset: { top: 9, start: 10 } });
    const held = geometry(free({ end: 65, bottom: 58 }));
    expect(stepMove(held, { x: 1, y: -1 }).patch).toEqual({ inset: { end: 64, bottom: 59 } });
  });

  it("mirrors right to left and steps a percentage by a percent", () => {
    const rtl = geometry(free({ start: 10, top: "10%" }), { rtl: true });
    expect(stepMove(rtl, { x: 1, y: 1 }).patch).toEqual({ inset: { start: 9, top: "11%" } });
  });

  it("stays inside its parent", () => {
    const placed = geometry(free({ top: 0, start: 74 }));
    expect(stepMove(placed, { x: 4, y: -1 }).patch).toEqual({ inset: { top: 0, start: 75 } });
  });

  it("writes the start and top of a node placed where it is drawn", () => {
    expect(stepMove(geometry(free(undefined)), { x: 1, y: 0 }).patch).toEqual({
      inset: { start: 11, top: 5 },
    });
  });
});

describe("where the handles are pressed", () => {
  const overlap = (a: Target, b: Target) =>
    a.left < b.left + b.width &&
    b.left < a.left + a.width &&
    a.top < b.top + b.height &&
    b.top < a.top + a.height;
  const covers = (target: Target, x: number, y: number) =>
    x >= target.left &&
    x < target.left + target.width &&
    y >= target.top &&
    y < target.top + target.height;
  const at = (targets: Target[], x: number, y: number) =>
    targets.filter((target) => covers(target, x, y)).map((target) => target.handle);
  const sizes = [
    [641, 44],
    [82, 44],
    [100, 50],
    [36, 36],
    [35, 80],
    [20, 20],
    [8, 4],
    [0, 0],
    [1200, 900],
  ] as const;

  it("are each a 24 × 24 target, and no two overlap", () => {
    for (const rtl of [false, true]) {
      for (const [width, height] of sizes) {
        const targets = handleTargets(width, height, rtl);
        for (const target of targets) {
          expect(target.width).toBe(TARGET);
          expect(target.height).toBe(TARGET);
        }
        for (const [i, a] of targets.entries())
          for (const b of targets.slice(i + 1))
            expect(overlap(a, b), `${a.handle} ${b.handle}`).toBe(false);
      }
    }
  });

  it("leave the node's box 8 px in from its edges to the node, and lie mostly outside it", () => {
    for (const [width, height] of sizes) {
      for (const target of handleTargets(width, height, false)) {
        // The part inside the box is at most REACH_IN deep, less than GRIP.
        const inside = {
          left: Math.max(target.left, GRIP),
          top: Math.max(target.top, GRIP),
          right: Math.min(target.left + target.width, width - GRIP),
          bottom: Math.min(target.top + target.height, height - GRIP),
        };
        const covered = inside.right > inside.left && inside.bottom > inside.top;
        expect(covered, `${width}×${height} ${target.handle}`).toBe(false);
        const deep = Math.max(Math.min(target.left + TARGET, width) - Math.max(target.left, 0), 0);
        const tall = Math.max(Math.min(target.top + TARGET, height) - Math.max(target.top, 0), 0);
        expect(deep * tall).toBeLessThanOrEqual(TARGET * REACH_IN);
      }
    }
  });

  it("give a 641 × 44 node's middle to the node and its end edge's middle to the end edge", () => {
    const targets = handleTargets(641, 44, false);
    expect(targets.map((target) => target.handle)).toEqual(HANDLES);
    expect(at(targets, 320, 22)).toEqual([]);
    expect(at(targets, 641, 22)).toEqual(["end"]);
    expect(at(targets, 645, 22)).toEqual(["end"]);
    expect(at(targets, 320, 46)).toEqual(["bottom"]);
    expect(at(targets, 641, 44)).toEqual(["bottom-end"]);
    // Right to left, the end edge is on the left.
    expect(at(handleTargets(641, 44, true), 0, 22)).toEqual(["end"]);
  });

  it("keep an 82 × 44 button's body to the button", () => {
    const targets = handleTargets(82, 44, false);
    expect(targets).toHaveLength(8);
    for (let x = GRIP; x < 82 - GRIP; x += 1)
      for (let y = GRIP; y < 44 - GRIP; y += 1) expect(at(targets, x, y)).toEqual([]);
  });

  it("draw a square on the point each handle moves", () => {
    const end = handleTargets(100, 50, false).find((target) => target.handle === "end");
    expect(end).toEqual({
      handle: "end",
      left: 94,
      top: 13,
      width: 24,
      height: 24,
      mark: { x: 6, y: 12 },
    });
  });

  it("leave an edge's middle out where it does not fit between the corners", () => {
    // 30 wide: no room between the top corners for the top and bottom edges' middles.
    expect(handleTargets(30, 80, false).map((target) => target.handle)).toEqual([
      "top-start",
      "top-end",
      "end",
      "bottom-end",
      "bottom-start",
      "start",
    ]);
    // 20 × 20: the corners alone, each still 24 × 24.
    expect(handleTargets(20, 20, false).map((target) => target.handle)).toEqual([
      "top-start",
      "top-end",
      "bottom-end",
      "bottom-start",
    ]);
    // The corners move both ways from the keyboard: the side with no middle handle still resizes.
    const g = geometry(undefined, { box: box(40, 20, 45, 25) });
    expect(stepResize(g, "top-end", { x: 0, y: -1 }).patch).toEqual({ height: 2 });
    expect(stepResize(g, "top-end", { x: 1, y: 0 }).patch).toEqual({ width: 2 });
  });
});

describe("what a drag writes", () => {
  /** A 641 × 44 button at the top of the root: a column whose height is its content's. */
  const inRoot = (more: Partial<Geometry> = {}) =>
    geometry(undefined, {
      box: box(0, 0, 641, 44),
      parent: box(0, 0, 641, 200),
      // Along the column, what the siblings leave is about the button's own height.
      room: { width: 641, height: 44 },
      ...more,
    });

  it("writes only the axis the pointer moved along", () => {
    expect(dragResize(inRoot(), "bottom-start", 200, 0, false).patch).toEqual({ width: 110 });
    expect(dragResize(inRoot(), "bottom-end", -200, 2, false).patch).toEqual({ width: 110 });
    expect(dragResize(inRoot(), "bottom-end", 1, 12, false).patch).toEqual({ height: 14 });
  });

  it("offers no fill along a parent whose size is its content's", () => {
    const sized = dragResize(inRoot(), "bottom", 0, 2, false);
    expect(sized.patch).toEqual({});
    expect(dragResize(inRoot(), "bottom", 0, 4, false).patch).toEqual({ height: 12 });
    expect(dragResize(inRoot(), "bottom", 0, 40, false).patch).toEqual({ height: 21 });
    // Nor is it held to that parent: only to the most units a length takes.
    expect(dragResize(inRoot(), "bottom", 0, 5000, false).patch).toEqual({ height: 480 });
  });

  it("fills at or past the room a parent with a set size gives, and stays within it short of that", () => {
    const narrow = inRoot({ box: box(0, 0, 400, 44) });
    expect(dragResize(narrow, "end", 900, 0, false).patch).toEqual({ width: "fill" });
    expect(dragResize(narrow, "end", 238, 0, false).patch).toEqual({ width: "fill" });
    expect(dragResize(narrow, "end", 200, 0, false).patch).toEqual({ width: 150 });
    // With Alt, a percentage no larger than the room.
    expect(dragResize(narrow, "end", 900, 0, true).patch).toEqual({ width: "100%" });
  });

  it("keeps a freely placed node inside its parent", () => {
    const placed = geometry(free({ top: 5, start: 10 }), {
      parent: box(0, 0, 641, 200),
      room: { width: 641, height: 200 },
      fills: { width: true, height: true },
    });
    const sized = dragResize(placed, "bottom-end", 2000, 2000, false);
    // 601 × 180 px are left from its start and top: 150 × 45 units.
    expect(sized.patch).toEqual({ width: 150, height: 45 });
    expect(sized.snapped).toBe(false);
    // From its start edge it goes no farther than the parent's start.
    expect(dragResize(placed, "start", -2000, 0, false).patch).toEqual({
      width: 35,
      inset: { top: 5, start: 0 },
    });
    // Held at its parent's start, reaching the end is fill.
    const atStart = geometry(free({ top: 5, start: 0 }), {
      box: box(0, 20, 100, 70),
      parent: box(0, 0, 641, 200),
      fills: { width: true, height: true },
    });
    expect(dragResize(atStart, "end", 2000, 0, false).patch).toEqual({ width: "fill" });
  });
});

describe("End on a handle", () => {
  it("fills only where the parent gives a set room, and says where it did not", () => {
    const sized = presetResize(geometry(), "bottom-end", "fill");
    expect(sized.patch).toEqual({ width: "fill" });
    expect(sized.unfilled).toEqual(["height"]);
    const none = presetResize(geometry(), "bottom", "fill");
    expect(none.patch).toEqual({});
    expect(none.unfilled).toEqual(["height"]);
    expect(presetResize(geometry(), "bottom", "hug").unfilled).toBeUndefined();
  });

  it("fills a freely placed node's parent from its edge, held there", () => {
    expect(presetResize(geometry(free({ top: 5, start: 10 })), "end", "fill").patch).toEqual({
      width: "fill",
      inset: { top: 5, start: 0 },
    });
    expect(presetResize(geometry(free({ end: 4 })), "bottom", "fill").patch).toEqual({
      height: "fill",
      inset: { end: 4, top: 0 },
    });
  });
});

describe("where fill means a size", () => {
  const root: Link = { layout: undefined };
  type Props = Record<string, string>;
  const column = (layout?: GenLayout, parentProps?: Props): Link => ({
    layout,
    flow: "column",
    ...(parentProps ? { parentProps } : {}),
  });
  const row = (layout?: GenLayout, parentProps?: Props): Link => ({
    layout,
    flow: "row",
    ...(parentProps ? { parentProps } : {}),
  });

  it("in the root column: across it, not along it", () => {
    expect(fillOffered([column(), root], "width")).toBe(true);
    expect(fillOffered([column(), root], "height")).toBe(false);
  });

  it("in a row stretched across the root: along it, not across it", () => {
    const chain = [row(), column(), root];
    expect(fillOffered(chain, "width")).toBe(true);
    expect(fillOffered(chain, "height")).toBe(false);
    // A row the root centres takes its content's width: nothing set to fill.
    expect(fillOffered([row(), column(undefined, { alignItems: "center" }), root], "width")).toBe(
      false,
    );
    // A row with a set height gives its children that height across it.
    expect(fillOffered([row(), column({ height: 40 }), root], "height")).toBe(true);
  });

  it("not across a wrapping line, nor along a grid's rows; always placed freely", () => {
    expect(fillOffered([{ ...row(), wrap: true }, column({ height: 40 }), root], "height")).toBe(
      false,
    );
    const grid: Link = { layout: undefined, flow: "grid" };
    expect(fillOffered([grid, column(), root], "width")).toBe(true);
    expect(fillOffered([grid, column({ height: 40 }), root], "height")).toBe(false);
    expect(fillOffered([column({ position: "absolute" }), column(), root], "height")).toBe(true);
  });

  it("reads which sizes a parent gives and which are set", () => {
    expect(parentGives(column(), "width")).toBe(true);
    expect(parentGives(column(), "height")).toBe(false);
    expect(parentGives(column({ height: "fill" }), "height")).toBe(true);
    expect(parentGives(column({ align: "end" }), "width")).toBe(false);
    expect(parentGives(row(undefined, { alignItems: "start" }), "height")).toBe(false);
    expect(parentGives({ layout: undefined, flow: "grid" }, "height")).toBe(true);
    expect(
      parentGives(
        { layout: undefined, flow: "grid", parentProps: { justifyItems: "center" } },
        "width",
      ),
    ).toBe(false);
    expect(parentGives({ layout: undefined, flow: "block" }, "width")).toBe(false);
    expect(parentGives(column({ width: "hug" }), "width")).toBe(false);
    expect(definiteSize([column({ width: 40 }), root], "width")).toBe(true);
    expect(definiteSize([column({ width: "hug" }), root], "width")).toBe(false);
    expect(definiteSize([root], "height")).toBe(false);
  });
});
