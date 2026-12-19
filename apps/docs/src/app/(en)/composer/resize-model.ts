/*
 * Direct manipulation on the canvas, as pure geometry: a drag or a key press on a selected node's
 * handle, or on a freely placed node, turned into the one `layout` patch it commits. Sizes and
 * places are spacing units or percentages of the parent only, never pixels: what the pointer gives
 * is snapped to them here. Boxes are in the design's own (unzoomed) pixels; the canvas divides by
 * its zoom before it asks. Sides are logical: `start` and `end` follow the writing direction.
 */

import type { Box, LayoutPatch } from "@weiui/composer-engine";
import type {
  GenLayout,
  LayoutFlow,
  LayoutLength,
  LayoutSides,
  LayoutSize,
} from "@weiui/genui/layout";

/** The largest length in spacing units a layout takes. */
export const MAX_UNITS = 480;

export type Side = "top" | "bottom" | "start" | "end";
/** A resize handle: an edge or a corner, named by its logical sides. */
export type Handle =
  "top-start" | "top" | "top-end" | "end" | "bottom-end" | "bottom" | "bottom-start" | "start";
/** Clockwise from the top start corner: the order they are drawn and reached with Tab. */
export const HANDLES: readonly Handle[] = [
  "top-start",
  "top",
  "top-end",
  "end",
  "bottom-end",
  "bottom",
  "bottom-start",
  "start",
];

/** The sides a handle moves: an edge one, a corner two. */
export function sidesOf(handle: Handle): {
  inline?: "start" | "end";
  block?: "top" | "bottom";
} {
  const out: { inline?: "start" | "end"; block?: "top" | "bottom" } = {};
  for (const part of handle.split("-")) {
    if (part === "start" || part === "end") out.inline = part;
    else if (part === "top" || part === "bottom") out.block = part;
  }
  return out;
}

/** Which way on the screen a handle moves out of its node: -1, 0 or 1 on each axis. */
export function outward(handle: Handle, rtl: boolean): { x: number; y: number } {
  const { inline, block } = sidesOf(handle);
  const x = inline === undefined ? 0 : (inline === "end") !== rtl ? 1 : -1;
  const y = block === undefined ? 0 : block === "bottom" ? 1 : -1;
  return { x, y };
}

/** Where a handle sits on its node's box, as fractions of its width and height, on the screen. */
export function anchorOf(handle: Handle, rtl: boolean): { x: number; y: number } {
  const { x, y } = outward(handle, rtl);
  return { x: (x + 1) / 2, y: (y + 1) / 2 };
}

/** A handle's pointer target, in screen pixels: 24 × 24 (WCAG 2.5.8). */
export const TARGET = 24;
/** How far a target reaches into its node; the rest of it lies outside. */
export const REACH_IN = 6;
/** The node's own box this far in from its edges is never under a handle: it is what a press on
 * the node itself takes (a freely placed node is moved by it). More than `REACH_IN`. */
export const GRIP = 8;

/** Where a handle is drawn and pressed: relative to its node's top left on the screen. */
export interface Target {
  handle: Handle;
  left: number;
  top: number;
  width: number;
  height: number;
  /** The edge or corner point it moves, from the target's own top left: its square's centre. */
  mark: { x: number; y: number };
}

/**
 * The handles' targets on a node drawn `width` × `height` screen pixels. Each is `TARGET` square
 * and lies outside its edge but for `REACH_IN` (half the node, on a node narrower than twice
 * that), so no two overlap and the node's box `GRIP` in from its edges is never covered. An
 * edge's middle handle is drawn only where it fits between that edge's corners; where it does
 * not, the corners move that side (by pointer, and by arrow keys on either axis).
 */
export function handleTargets(width: number, height: number, rtl: boolean): Target[] {
  const w = Math.max(0, width);
  const h = Math.max(0, height);
  const inX = Math.min(REACH_IN, w / 2);
  const inY = Math.min(REACH_IN, h / 2);
  const middleX = w - 2 * inX >= TARGET;
  const middleY = h - 2 * inY >= TARGET;
  const along = (way: number, size: number, inward: number) =>
    way < 0 ? inward - TARGET : way > 0 ? size - inward : (size - TARGET) / 2;
  return HANDLES.flatMap((handle) => {
    const way = outward(handle, rtl);
    if ((way.x === 0 && !middleX) || (way.y === 0 && !middleY)) return [];
    const left = along(way.x, w, inX);
    const top = along(way.y, h, inY);
    const at = anchorOf(handle, rtl);
    return [
      {
        handle,
        left,
        top,
        width: TARGET,
        height: TARGET,
        mark: { x: at.x * w - left, y: at.y * h - top },
      },
    ];
  });
}

const clamp = (value: number, low: number, high: number) => Math.min(high, Math.max(low, value));

/** Design pixels as whole spacing units, 0–480. */
export const toUnits = (px: number, unit: number): number =>
  clamp(Math.round(px / (unit || 4)), 0, MAX_UNITS);

/** Design pixels as a whole percentage of `base`, 0–100 %. */
export const toPercent = (px: number, base: number): `${number}%` =>
  `${clamp(base > 0 ? Math.round((px / base) * 100) : 0, 0, 100)}%`;

const isPercent = (value: unknown): value is `${number}%` =>
  typeof value === "string" && value.endsWith("%");
const percentOf = (value: `${number}%`) => Number.parseInt(value, 10) || 0;

/** A length in design pixels: units times the unit, a percentage of `base`. */
export function lengthPx(value: LayoutLength, unit: number, base: number): number {
  return isPercent(value) ? (percentOf(value) / 100) * base : value * unit;
}

/** What a readout says of a size or an inset. */
export type Reading =
  | { kind: "units"; units: number; px: number }
  | { kind: "percent"; value: `${number}%` }
  | { kind: "fill" }
  | { kind: "hug" };

export function readingOf(value: LayoutSize, unit: number): Reading {
  if (value === "fill" || value === "hug") return { kind: value };
  if (isPercent(value)) return { kind: "percent", value };
  return { kind: "units", units: value, px: value * unit };
}

/** A box in its parent by its logical sides: how far each side is from the parent's, and its size. */
export interface Placed {
  start: number;
  end: number;
  top: number;
  bottom: number;
  width: number;
  height: number;
}

export function placedIn(box: Box, parent: Box, rtl: boolean): Placed {
  const left = box.left - parent.left;
  const right = parent.right - box.right;
  return {
    start: rtl ? right : left,
    end: rtl ? left : right,
    top: box.top - parent.top,
    bottom: parent.bottom - box.bottom,
    width: box.right - box.left,
    height: box.bottom - box.top,
  };
}

/** What a direct manipulation measures of its node, in design pixels. */
export interface Geometry {
  layout: GenLayout | undefined;
  rtl: boolean;
  /** The node's box. */
  box: Box;
  /** The box its percentages and insets are measured against: its parent's content box in flow,
   * its padding box when it is placed. */
  parent: Box;
  /** The room `fill` takes on each axis: what its parent gives it. */
  room: { width: number; height: number };
  /** Whether its parent gives it a set room on each axis (`fillOffered`): only there does `fill`
   * mean a size, and only there is a size kept within `room`. */
  fills: { width: boolean; height: boolean };
  /** Design pixels in one spacing unit (`--wui-spacing-1`). */
  unit: number;
  /** The axis `align` places it on in its parent's flow; `fill` there leaves no room for `align`. */
  cross?: "width" | "height";
}

export type Axis = "width" | "height";

/** A node as far as the room it is given goes: its layout, and how its parent lays it out. */
export interface Link {
  layout: GenLayout | undefined;
  /** How its parent lays it out; none for the root. */
  flow?: LayoutFlow;
  /** Its parent's line wraps: across it, a child is stretched to its line, not to its parent. */
  wrap?: boolean;
  /** Its parent's layout: `alignItems` and, in a grid, `justify` place it in its parent. */
  parentLayout?: GenLayout;
}

const isStretch = (value: string | undefined) => value === undefined || value === "stretch";

/**
 * Whether a node's size on an axis is the one its parent gives it, as GenUI draws it: `fill`, or,
 * with no size of its own, stretched across a row's or a column's axis (unless it or its parent
 * aligns it otherwise) or in a grid's cell (both ways). A length, a percentage or `hug` is its own.
 */
export function parentGives(link: Link, axis: Axis): boolean {
  const value = link.layout?.[axis];
  if (value !== undefined && value !== "fill") return false;
  if (value === "fill") return true;
  if (link.layout?.position === "absolute") return false;
  const { flow, parentLayout } = link;
  if (flow === "grid") {
    if (axis === "width") return !["start", "center", "end"].includes(parentLayout?.justify ?? "");
    return isStretch(link.layout?.align ?? parentLayout?.alignItems);
  }
  const cross = flow === "column" ? "width" : flow === "row" ? "height" : undefined;
  return axis === cross && isStretch(link.layout?.align ?? parentLayout?.alignItems);
}

/**
 * Whether a node's size on an axis is set before its content is laid out: `chain` is the node,
 * then its ancestors up to the root. The root's width is the design's; its height is its content's.
 * A length is set; `hug` is not; a percentage or a size its parent gives is set where the parent's
 * is (a grid's rows and a wrapping line's cross size come from their content: not set).
 */
export function definiteSize(chain: readonly Link[], axis: Axis): boolean {
  const [link, ...up] = chain;
  if (!link) return axis === "width";
  const value = link.layout?.[axis];
  if (typeof value === "number") return true;
  if (value === "hug") return false;
  if (link.flow === undefined) return axis === "width";
  if (link.layout?.position === "absolute") return value !== undefined;
  if (isPercent(value)) return definiteSize(up, axis);
  return parentGives(link, axis) && fillOffered(chain, axis);
}

/**
 * Whether `fill` means a size for the node `chain[0]` on an axis: its parent gives it a set room
 * there. Placed freely, always (the box it is placed against). In a row or a column, where the
 * parent's size that way is set — along the line or across it, but not across a wrapping line;
 * in a grid, its column's width but not its row's height; in a block, where the parent's is set.
 */
export function fillOffered(chain: readonly Link[], axis: Axis): boolean {
  const [link, ...up] = chain;
  if (!link || link.flow === undefined) return false;
  if (link.layout?.position === "absolute") return true;
  if (link.flow === "grid" && axis === "height") return false;
  const cross = link.flow === "column" ? "width" : link.flow === "row" ? "height" : undefined;
  if (axis === cross && link.wrap) return false;
  return definiteSize(up, axis);
}

export interface Sized {
  /** The patch to commit; empty when nothing would change. */
  patch: LayoutPatch;
  width?: Reading;
  height?: Reading;
  /** A size was caught by the parent's room (`fill`). */
  snapped: boolean;
  /** The axes `fill` was asked for and not set on: the parent gives no set room there. */
  unfilled?: Axis[];
}

const positioned = (geometry: Geometry) => geometry.layout?.position === "absolute";
const axisOf = (side: Side) => (side === "start" || side === "end" ? "width" : "height");
const opposite: Record<Side, Side> = { start: "end", end: "start", top: "bottom", bottom: "top" };

/**
 * The patch that gives the node these sizes. A placed node keeps the side opposite the handle
 * where it is: the inset of the side the handle moves follows the size, unless the node is held
 * by the opposite side alone (then that side stays and only the size changes).
 */
function sized(
  geometry: Geometry,
  handle: Handle,
  values: { width?: LayoutSize; height?: LayoutSize },
): Sized {
  const patch: Record<string, unknown> = {};
  const placed = placedIn(geometry.box, geometry.parent, geometry.rtl);
  const free = positioned(geometry);
  const inset: Record<string, LayoutLength> = { ...geometry.layout?.inset };
  let insetChanged = false;
  let snapped = false;
  const { inline, block } = sidesOf(handle);
  for (const side of [inline, block]) {
    if (side === undefined) continue;
    const key = axisOf(side);
    const value = values[key];
    if (value === undefined) continue;
    patch[key] = value;
    if (value === "fill") snapped = true;
    const base = key === "width" ? placed.width : placed.height;
    const parentSize =
      key === "width"
        ? geometry.parent.right - geometry.parent.left
        : geometry.parent.bottom - geometry.parent.top;
    if (!free) {
      const align = geometry.layout?.align;
      if (value === "fill" && geometry.cross === key && align !== undefined && align !== "stretch")
        patch.align = null;
      continue;
    }
    if (value === "hug") continue;
    if (value === "fill") {
      // The whole box it is placed against: held at 0 on that axis, so it stays inside it.
      const held = [side, opposite[side]].filter((each) => inset[each] !== undefined);
      for (const each of held.length
        ? held
        : [side === "start" || side === "end" ? "start" : "top"])
        inset[each] = 0;
      insetChanged = true;
      continue;
    }
    const now = lengthPx(value, geometry.unit, parentSize);
    const held = inset[side] !== undefined;
    const heldOpposite = inset[opposite[side]] !== undefined;
    // In its static place a node is held by its start and top: those move with the handle too.
    const moves = held || (!heldOpposite && (side === "start" || side === "top"));
    if (!moves) continue;
    const offset = Math.max(0, placed[side] - (now - base));
    const current = inset[side];
    inset[side] = isPercent(current)
      ? toPercent(offset, parentSize)
      : toUnits(offset, geometry.unit);
    insetChanged = true;
  }
  if (insetChanged) patch.inset = inset;
  const out: Sized = { patch: unchanged(geometry.layout, patch), snapped };
  if (values.width !== undefined) out.width = readingOf(values.width, geometry.unit);
  if (values.height !== undefined) out.height = readingOf(values.height, geometry.unit);
  return out;
}

/** The patch without what it would not change. */
function unchanged(layout: GenLayout | undefined, patch: Record<string, unknown>): LayoutPatch {
  const out: Record<string, unknown> = {};
  const current = (layout ?? {}) as Record<string, unknown>;
  for (const [key, value] of Object.entries(patch)) {
    const was = current[key];
    if (value === null ? was !== undefined : JSON.stringify(was) !== JSON.stringify(value))
      out[key] = value;
  }
  return out as LayoutPatch;
}

/**
 * How far a handle that moves `side` may take the node's size on that axis, in design pixels, and
 * the size at which it fills (none where `fill` means nothing there). Placed freely, it keeps the
 * opposite side where it is and stays inside the box it is placed against, filling it only from
 * that box's edge. In flow, a parent that gives a set room keeps it within that room; one that
 * does not (its size comes from its content) leaves it to the most units a length takes.
 */
function reachOf(geometry: Geometry, side: Side): { most: number; fill?: number } {
  const axis = axisOf(side);
  const cap = MAX_UNITS * geometry.unit;
  if (positioned(geometry)) {
    const placed = placedIn(geometry.box, geometry.parent, geometry.rtl);
    const whole =
      axis === "width"
        ? geometry.parent.right - geometry.parent.left
        : geometry.parent.bottom - geometry.parent.top;
    const behind = Math.max(0, placed[opposite[side]]);
    const most = Math.max(0, whole - behind);
    return { most: Math.min(cap, most), ...(behind < geometry.unit / 2 ? { fill: most } : {}) };
  }
  if (!geometry.fills[axis]) return { most: cap };
  const room = Math.max(0, geometry.room[axis]);
  return { most: Math.min(cap, room), fill: room };
}

const sizeOf = (box: Box, axis: Axis) =>
  axis === "width" ? box.right - box.left : box.bottom - box.top;

/**
 * A handle dragged by (dx, dy) design pixels on the screen. Only an axis the pointer moved a unit
 * or more along is written, and an edge writes its own axis only. A size is snapped to whole units
 * and kept within the reach `reachOf` gives; where the parent gives a set room, reaching it (within
 * a unit) or going past it is `fill`. With `percent`, a size is a percentage of the parent instead.
 */
export function dragResize(
  geometry: Geometry,
  handle: Handle,
  dx: number,
  dy: number,
  percent: boolean,
): Sized {
  const way = outward(handle, geometry.rtl);
  const { inline, block } = sidesOf(handle);
  const values: { width?: LayoutSize; height?: LayoutSize } = {};
  const parent = geometry.parent;
  for (const [key, side, grow] of [
    ["width", inline, way.x * dx],
    ["height", block, way.y * dy],
  ] as const) {
    if (side === undefined || Math.abs(grow) < (geometry.unit || 4)) continue;
    const size = sizeOf(geometry.box, key);
    const { most, fill } = reachOf(geometry, side);
    // Already past its reach, it is not pulled in by a drag out.
    const upper = Math.min(MAX_UNITS * geometry.unit, Math.max(most, size));
    const raw = size + grow;
    const target = clamp(raw, 0, upper);
    const base = sizeOf(parent, key);
    // Rounded to a whole unit or percent, never past the reach.
    if (percent)
      values[key] = `${Math.min(
        Number.parseInt(toPercent(target, base), 10),
        base > 0 ? Math.floor((upper / base) * 100) : 0,
      )}%`;
    else if (fill !== undefined && fill > 0 && raw >= fill - geometry.unit) values[key] = "fill";
    else
      values[key] = Math.min(
        toUnits(target, geometry.unit),
        Math.floor(upper / (geometry.unit || 4)),
      );
  }
  return sized(geometry, handle, values);
}

/**
 * A key press on a handle: `steps` out of the node (negative: into it) on each axis the handle
 * moves. A percentage steps by whole percents, anything else by whole units from its drawn size;
 * a step out stops at the reach `reachOf` gives.
 */
export function stepResize(
  geometry: Geometry,
  handle: Handle,
  steps: { x: number; y: number },
): Sized {
  const way = outward(handle, geometry.rtl);
  const { inline, block } = sidesOf(handle);
  const values: { width?: LayoutSize; height?: LayoutSize } = {};
  for (const [key, side, step] of [
    ["width", inline, way.x * steps.x],
    ["height", block, way.y * steps.y],
  ] as const) {
    if (side === undefined || step === 0) continue;
    const size = sizeOf(geometry.box, key);
    const { most } = reachOf(geometry, side);
    const current = geometry.layout?.[key];
    const base = sizeOf(geometry.parent, key);
    const [from, upper, top] = isPercent(current)
      ? [percentOf(current), base > 0 ? Math.floor((most / base) * 100) : 100, 100]
      : [
          typeof current === "number" ? current : toUnits(size, geometry.unit),
          Math.floor(most / (geometry.unit || 4)),
          MAX_UNITS,
        ];
    const next = clamp(
      step > 0 ? Math.min(from + step, Math.max(from, upper)) : from + step,
      0,
      top,
    );
    values[key] = isPercent(current) ? `${next}%` : next;
  }
  return sized(geometry, handle, values);
}

/**
 * The sizes a handle moves, set to `hug` or `fill`. `fill` is set only on an axis the parent gives
 * a set room on; the others are left as they are and named in `unfilled`.
 */
export function presetResize(geometry: Geometry, handle: Handle, size: "hug" | "fill"): Sized {
  const { inline, block } = sidesOf(handle);
  const values: { width?: LayoutSize; height?: LayoutSize } = {};
  const unfilled: Axis[] = [];
  for (const [key, side] of [
    ["width", inline],
    ["height", block],
  ] as const) {
    if (side === undefined) continue;
    if (size === "fill" && reachOf(geometry, side).fill === undefined && !positioned(geometry))
      unfilled.push(key);
    else values[key] = size;
  }
  const out = sized(geometry, handle, values);
  return unfilled.length ? { ...out, unfilled } : out;
}

/** A line a placed node is aligned on: `x` a vertical one, `y` a horizontal one, in design pixels. */
export interface Guide {
  axis: "x" | "y";
  at: number;
  from: number;
  to: number;
}

export interface Placement {
  geometry: Geometry;
  /** The boxes of its siblings, to align with. */
  siblings: readonly Box[];
}

export interface Moved {
  patch: LayoutPatch;
  /** The insets it is placed with now. */
  inset: LayoutSides;
  guides: Guide[];
  /** Where it is drawn now, on the screen. */
  box: Box;
}

const linesOf = (low: number, high: number) => [low, (low + high) / 2, high];

/** The insets that place `box` in its parent: on the sides it is held by, in their kind of length. */
function insetFor(geometry: Geometry, box: Box): LayoutSides {
  const placed = placedIn(box, geometry.parent, geometry.rtl);
  const inset: Record<string, LayoutLength> = { ...geometry.layout?.inset };
  const width = geometry.parent.right - geometry.parent.left;
  const height = geometry.parent.bottom - geometry.parent.top;
  for (const [low, high, base] of [
    ["start", "end", width],
    ["top", "bottom", height],
  ] as const) {
    // Held by its end (or bottom) alone, it stays held there; otherwise by its start (or top).
    const sides: Side[] = inset[low] === undefined && inset[high] !== undefined ? [high] : [low];
    if (inset[low] !== undefined && inset[high] !== undefined) sides.push(high);
    for (const side of sides) {
      const current = inset[side];
      inset[side] = isPercent(current)
        ? toPercent(placed[side], base)
        : toUnits(placed[side], geometry.unit);
    }
  }
  return inset;
}

/** Keeps a box of this size inside the parent, on one axis. */
function keepIn(low: number, size: number, parentLow: number, parentHigh: number): number {
  return clamp(low, parentLow, Math.max(parentLow, parentHigh - size));
}

/**
 * A placed node dragged by (dx, dy) design pixels: kept inside its parent, caught by the parent's
 * edges and middle and its siblings' within `threshold` (the lines drawn), then placed by whole
 * units on the sides it is held by.
 */
export function dragMove(
  { geometry, siblings }: Placement,
  dx: number,
  dy: number,
  threshold: number,
): Moved {
  const { box, parent } = geometry;
  const width = box.right - box.left;
  const height = box.bottom - box.top;
  let left = keepIn(box.left + dx, width, parent.left, parent.right);
  let top = keepIn(box.top + dy, height, parent.top, parent.bottom);
  const targets = [parent, ...siblings];
  const catches: { axis: "x" | "y"; at: number; target: Box }[] = [];
  for (const axis of ["x", "y"] as const) {
    const low = axis === "x" ? left : top;
    const size = axis === "x" ? width : height;
    let best: { distance: number; at: number; target: Box } | undefined;
    for (const target of targets) {
      const lines =
        axis === "x" ? linesOf(target.left, target.right) : linesOf(target.top, target.bottom);
      for (const line of lines) {
        for (const own of linesOf(low, low + size)) {
          const distance = line - own;
          if (
            Math.abs(distance) <= threshold &&
            (!best || Math.abs(distance) < Math.abs(best.distance))
          )
            best = { distance, at: line, target };
        }
      }
    }
    if (!best) continue;
    if (axis === "x") left = keepIn(left + best.distance, width, parent.left, parent.right);
    else top = keepIn(top + best.distance, height, parent.top, parent.bottom);
    catches.push({ axis, at: best.at, target: best.target });
  }
  const moved: Box = { left, top, right: left + width, bottom: top + height };
  const inset = insetFor(geometry, moved);
  const guides = catches.map(({ axis, at, target }) =>
    axis === "x"
      ? {
          axis,
          at,
          from: Math.min(target.top, moved.top),
          to: Math.max(target.bottom, moved.bottom),
        }
      : {
          axis,
          at,
          from: Math.min(target.left, moved.left),
          to: Math.max(target.right, moved.right),
        },
  );
  return {
    patch: unchanged(geometry.layout, { inset }),
    inset,
    guides,
    box: moved,
  };
}

/**
 * A placed node moved by keys: `steps` on the screen (x to the right, y down), one unit each (one
 * percent where its inset is a percentage), on the sides it is held by; kept inside its parent.
 */
export function stepMove(geometry: Geometry, steps: { x: number; y: number }): Moved {
  const { box, parent, unit } = geometry;
  const placed = placedIn(box, parent, geometry.rtl);
  const width = parent.right - parent.left;
  const height = parent.bottom - parent.top;
  // Held by nothing on an axis, it is held by its start or top where it is drawn.
  const inset: Record<string, LayoutLength> = { ...geometry.layout?.inset };
  for (const [low, high] of [
    ["start", "end"],
    ["top", "bottom"],
  ] as const) {
    if (inset[low] === undefined && inset[high] === undefined)
      inset[low] = toUnits(placed[low], unit);
  }
  const towardEnd = geometry.rtl ? -steps.x : steps.x;
  const by: Record<Side, number> = {
    start: towardEnd,
    end: -towardEnd,
    top: steps.y,
    bottom: -steps.y,
  };
  for (const side of ["start", "end", "top", "bottom"] as const) {
    const current = inset[side];
    if (current === undefined || by[side] === 0) continue;
    const base = axisOf(side) === "width" ? width : height;
    const room = Math.max(0, base - (axisOf(side) === "width" ? placed.width : placed.height));
    if (isPercent(current)) {
      const most = base > 0 ? Math.floor((room / base) * 100) : 0;
      inset[side] = `${clamp(percentOf(current) + by[side], 0, Math.max(most, 0))}%`;
    } else {
      inset[side] = clamp(current + by[side], 0, Math.max(0, Math.floor(room / (unit || 4))));
    }
  }
  const after = (side: Side) => {
    const value = inset[side];
    const base = axisOf(side) === "width" ? width : height;
    return value === undefined ? undefined : lengthPx(value, unit, base);
  };
  const start = after("start");
  const end = after("end");
  const top = after("top") ?? (after("bottom") === undefined ? placed.top : undefined);
  const bottom = after("bottom");
  const fromStart = start ?? width - (end ?? placed.end) - placed.width;
  const fromTop = top ?? height - (bottom ?? placed.bottom) - placed.height;
  const left = geometry.rtl ? parent.right - fromStart - placed.width : parent.left + fromStart;
  const moved: Box = {
    left,
    top: parent.top + fromTop,
    right: left + placed.width,
    bottom: parent.top + fromTop + placed.height,
  };
  return { patch: unchanged(geometry.layout, { inset }), inset, guides: [], box: moved };
}
