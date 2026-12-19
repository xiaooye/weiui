/*
 * The layout fields' and the layout bar's arithmetic, apart from React: what a control shows for a
 * layout, the patch a choice writes, where a node is when it is taken out of flow, and the batch
 * that turns one flow container into another. Nothing here checks a layout: the engine does, and
 * its refusal is what the fields show.
 */

import {
  type Command,
  type Component,
  catalog,
  childrenOf,
  type DesignNode,
  type Document,
  type Field,
  flowIn,
  type LayoutPatch,
  parentOf,
  type Value,
} from "@weiui/composer-engine";
import type { PropType } from "@weiui/genui";
import {
  type FlowKind,
  type GenLayout,
  type LayoutAlign,
  type LayoutFlow,
  type LayoutJustify,
  type LayoutLength,
  type LayoutSize,
  validateLayout,
} from "@weiui/genui/layout";
import { parentGives } from "./resize-model";

/** One spacing unit in pixels, as `--wui-spacing-1` is by default: what the fields show beside units. */
export const UNIT_PX = 4;
/** The most units a length takes, as GenUI's schema states it. */
export const MAX_UNITS = 480;

export type SizeMode = "hug" | "fill" | "fixed";
/** What a width or height is: unset (the component's own), hug, fill or a fixed length. */
export function sizeModeOf(value: LayoutSize | undefined): SizeMode | undefined {
  if (value === undefined) return undefined;
  return value === "hug" || value === "fill" ? value : "fixed";
}

export type LengthUnit = "units" | "percent";
/** A length as the text of its input and its unit. */
export function lengthParts(value: LayoutLength | undefined): { amount: string; unit: LengthUnit } {
  if (value === undefined) return { amount: "", unit: "units" };
  if (typeof value === "string") return { amount: value.slice(0, -1), unit: "percent" };
  return { amount: String(value), unit: "units" };
}

/** The input's text in a unit as a length; `null` (the key removed) when it is empty. */
export function lengthOf(amount: string, unit: LengthUnit): LayoutLength | null {
  const text = amount.trim();
  if (text === "") return null;
  if (unit === "percent") return `${Number(text)}%`;
  return Number(text);
}

/** Pixels of a number of units at the default spacing. */
export const pixelsOf = (units: number, unit = UNIT_PX) => units * unit;

/**
 * A measured distance as a length: whole units, or, past the most units a length takes, a whole
 * percentage of the parent's size along the same axis. Never negative.
 */
export function lengthFromPixels(pixels: number, unit: number, parent: number): LayoutLength {
  const size = Math.max(0, pixels);
  const units = Math.round(size / (unit > 0 ? unit : UNIT_PX));
  if (units <= MAX_UNITS) return units;
  const percent = parent > 0 ? Math.round((size / parent) * 100) : 100;
  return `${Math.min(100, Math.max(0, percent))}%`;
}

export interface Rect {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}
export interface Measure {
  /** The canvas's scale: screen pixels per CSS pixel. */
  readonly zoom: number;
  /** One spacing unit in CSS pixels. */
  readonly unit: number;
  /** The design is right to left: `start` is the right side. */
  readonly rtl: boolean;
  /** The parent's border widths in CSS pixels: a positioned child is placed inside them. */
  readonly border?: { readonly top: number; readonly left: number; readonly right: number };
}

/** How a node's parent lays it out: its flow, and its own layout (`alignItems`, `justify`). */
export interface InParent {
  readonly flow: LayoutFlow;
  readonly layout?: GenLayout;
}

/**
 * The patch that takes a node out of flow where it is now: `position`, and `inset` from the
 * parent's padding box to where it is drawn (both rectangles on screen, the zoom taken out). Placed
 * freely, a node takes its content's size; so only a size its parent gave it — `fill`, or stretched
 * across its parent's axis (both ways in a grid), as `parentGives` reads it — is fixed at what it
 * is drawn at, so the node does not change; the other axes are not written. `align` and `span`,
 * which place a node in flow, go.
 */
export function freePatch(
  child: Rect,
  parent: Rect,
  measure: Measure,
  layout: GenLayout | undefined,
  inParent: InParent,
): LayoutPatch {
  const zoom = measure.zoom > 0 ? measure.zoom : 1;
  const border = measure.border ?? { top: 0, left: 0, right: 0 };
  const inner = {
    width: (parent.right - parent.left) / zoom - border.left - border.right,
    height: (parent.bottom - parent.top) / zoom - border.top,
  };
  const top = (child.top - parent.top) / zoom - border.top;
  const start = measure.rtl
    ? (parent.right - child.right) / zoom - border.right
    : (child.left - parent.left) / zoom - border.left;
  const patch: Record<string, unknown> = {
    position: "absolute",
    inset: {
      top: lengthFromPixels(top, measure.unit, inner.height),
      start: lengthFromPixels(start, measure.unit, inner.width),
    },
    align: null,
    span: null,
  };
  for (const [key, size, whole] of [
    ["width", (child.right - child.left) / zoom, inner.width],
    ["height", (child.bottom - child.top) / zoom, inner.height],
  ] as const) {
    if (parentGives({ layout, flow: inParent.flow, parentLayout: inParent.layout }, key))
      patch[key] = lengthFromPixels(size, measure.unit, whole);
  }
  return patch as LayoutPatch;
}

/** The patch that puts a positioned node back in its parent's flow. */
export const flowPatch: LayoutPatch = { position: null, inset: null, layer: null };

export type PadPlace = "start" | "center" | "end";
export const PAD_PLACES: readonly PadPlace[] = ["start", "center", "end"];

/**
 * A cell of the alignment pad (its row top to bottom, its column start to end) as a container's
 * `alignItems` and `justify`: in a column the line runs down, so the rows are `justify`; in a row
 * and in a grid the rows are `alignItems`.
 */
export function padValues(
  flow: LayoutFlow,
  row: PadPlace,
  column: PadPlace,
): { alignItems: LayoutAlign; justify: LayoutJustify } {
  return flow === "column"
    ? { alignItems: column, justify: row }
    : { alignItems: row, justify: column };
}

/** The pad's cell a container's layout is at, when both its values are ones the pad has. */
export function padCellOf(
  flow: LayoutFlow,
  layout: GenLayout | undefined,
): { row: PadPlace; column: PadPlace } | undefined {
  const along = layout?.justify;
  const across = layout?.alignItems;
  const place = (value: string | undefined) =>
    PAD_PLACES.find((each) => each === value) as PadPlace | undefined;
  const a = place(along);
  const b = place(across);
  if (!a || !b) return undefined;
  return flow === "column" ? { row: a, column: b } : { row: b, column: a };
}

/** How the layout bar edits a container's prop, read off the prop's type in the catalog. */
export type BarControl =
  | { readonly kind: "toggle" }
  | { readonly kind: "choice"; readonly options: readonly (string | number)[] };

/** The control for a prop: a toggle for true or false, a choice for a closed list or a range. */
export function barControlOf(type: PropType): BarControl | undefined {
  if (type.type === "boolean") return { kind: "toggle" };
  if (type.type === "string") return type.enum ? { kind: "choice", options: type.enum } : undefined;
  if (type.type !== "number" && type.type !== "integer") return undefined;
  if (type.enum) return { kind: "choice", options: type.enum };
  const { minimum: low, maximum: high } = type;
  if (type.type !== "integer" || low === undefined || high === undefined || high - low > 24)
    return undefined;
  return { kind: "choice", options: Array.from({ length: high - low + 1 }, (_, i) => i + low) };
}

/** What a stack's `direction` prop says, as GenUI's `flowOf` reads it. */
export const DIRECTION_KEY = "direction";

export type Arrangement = "row" | "column" | "grid";
export const ARRANGEMENTS: readonly Arrangement[] = ["row", "column", "grid"];

/** How a container lays out its children now; nothing for one that is not a flow container. */
export function arrangementOf(node: DesignNode): Arrangement | undefined {
  if (catalog[node.component].flow === undefined) return undefined;
  const { flow } = flowIn(node);
  return flow === "block" ? undefined : flow;
}

/** The first component of the catalog that lays out its children this way. */
export function flowComponent(kind: FlowKind): Component | undefined {
  return (Object.keys(catalog) as Component[]).find((name) => catalog[name].flow === kind);
}

const fieldOf = (component: Component, key: string): Field | undefined =>
  catalog[component].fields.find((field) => field.key === key);

/** Why a container cannot be turned into another arrangement, or the batch that turns it. */
export type Rearranged =
  | { readonly commands: readonly Command[]; readonly select: string }
  | { readonly blocked: "same" | "root" | "unsupported" };

/**
 * The batch that lays a container's children out the other way: within one component, its
 * `direction` prop; between a stack and a grid, a new container where it is (the props both have
 * and its own layout kept, what the new one refuses of it left out), its children moved in, and it
 * removed. One batch: one step of the history. The root cannot be replaced that way.
 */
export function rearrange(doc: Document, id: string, to: Arrangement, fresh: string): Rearranged {
  const node = doc.nodes.find((each) => each.id === id);
  const now = node ? arrangementOf(node) : undefined;
  if (!node || now === undefined) return { blocked: "unsupported" };
  if (now === to) return { blocked: "same" };
  const kind: FlowKind = to === "grid" ? "grid" : "stack";
  if (catalog[node.component].flow === kind) {
    const field = fieldOf(node.component, DIRECTION_KEY);
    const allowed = field?.type.type === "string" ? field.type.enum : undefined;
    if (!allowed?.includes(to)) return { blocked: "unsupported" };
    return {
      commands: [{ type: "prop", id, key: DIRECTION_KEY, value: to }],
      select: id,
    };
  }
  const target = flowComponent(kind);
  const parent = parentOf(doc, id);
  if (!target) return { blocked: "unsupported" };
  if (!parent) return { blocked: "root" };
  const kids = childrenOf(node);
  const props: Record<string, Value> = {};
  for (const field of catalog[target].fields) {
    const value = node.props?.[field.key];
    if (value !== undefined && field.key !== DIRECTION_KEY) props[field.key] = value;
  }
  const columns = fieldOf(target, "columns");
  if (columns && (columns.type.type === "integer" || columns.type.type === "number")) {
    const low = Math.max(2, columns.type.minimum ?? 1);
    const high = columns.type.maximum ?? 12;
    props.columns = Math.min(high, Math.max(low, kids.length));
  }
  const direction = fieldOf(target, DIRECTION_KEY);
  if (direction?.type.type === "string" && direction.type.enum?.includes(to))
    props[DIRECTION_KEY] = to;
  const commands: Command[] = [
    {
      type: "insert",
      component: target,
      at: { parent: parent.id, index: childrenOf(parent).indexOf(id) },
      id: fresh,
      props,
    },
    ...kids.map(
      (child, index): Command => ({ type: "move", id: child, at: { parent: fresh, index } }),
    ),
    { type: "remove", id },
  ];
  if (node.layout) {
    // What the new container takes of the old one's layout, by GenUI's own rules.
    const kept = validateLayout(node.layout, { component: target, container: kind }).layout;
    if (kept) commands.push({ type: "layout", id: fresh, layout: kept });
  }
  return { commands, select: fresh };
}

/** The layout key an engine refusal is about: `layout.inset.top` is `inset`. */
export function issueKey(path: string): string {
  return path.replace(/^layout\.?/, "").split(".")[0] ?? "";
}

/** The canvas's element of a node, in the drawn design. */
export function nodeElement(id: string, root: ParentNode = document): HTMLElement | null {
  return root.querySelector<HTMLElement>(`.wc-design [data-genui-node="${CSS.escape(id)}"]`);
}

/** One spacing unit in CSS pixels where the design is drawn (a theme may change it). */
export function spacingUnit(at: HTMLElement): number {
  const probe = document.createElement("div");
  probe.style.cssText =
    "position:absolute;visibility:hidden;inline-size:calc(var(--wui-spacing-1) * 100);block-size:0";
  at.appendChild(probe);
  const width = probe.offsetWidth / 100;
  probe.remove();
  return width > 0 ? width : UNIT_PX;
}

/** The scale an element is drawn at: its box on screen over its own size. */
export function zoomOf(element: HTMLElement): number {
  const width = element.offsetWidth;
  const drawn = element.getBoundingClientRect().width;
  return width > 0 && drawn > 0 ? drawn / width : 1;
}

/** Where the node is drawn now, as the patch that keeps it there out of flow; nothing unmeasured. */
export function measureFree(doc: Document, id: string): LayoutPatch | undefined {
  const node = doc.nodes.find((each) => each.id === id);
  const parent = parentOf(doc, id);
  const element = nodeElement(id);
  const host = parent ? nodeElement(parent.id) : null;
  if (!node || !element || !host) return undefined;
  const style = getComputedStyle(host);
  const frame = element.closest<HTMLElement>(".wc-frame");
  const rtl = getComputedStyle(frame ?? element).direction === "rtl";
  return freePatch(
    element.getBoundingClientRect(),
    host.getBoundingClientRect(),
    {
      zoom: zoomOf(host),
      unit: spacingUnit(host),
      rtl,
      border: {
        top: Number.parseFloat(style.borderTopWidth) || 0,
        left: Number.parseFloat(style.borderLeftWidth) || 0,
        right: Number.parseFloat(style.borderRightWidth) || 0,
      },
    },
    node.layout,
    { flow: flowIn(parent).flow, ...(parent?.layout ? { layout: parent.layout } : {}) },
  );
}

/** The node's drawn width or height now, as a length; nothing unmeasured. */
export function measureSize(
  doc: Document,
  id: string,
  axis: "width" | "height",
): LayoutLength | undefined {
  const element = nodeElement(id);
  const parent = parentOf(doc, id);
  const host = parent ? nodeElement(parent.id) : null;
  if (!element) return undefined;
  const box = element.getBoundingClientRect();
  const zoom = zoomOf(element);
  const size = (axis === "width" ? box.right - box.left : box.bottom - box.top) / zoom;
  if (size <= 0) return undefined;
  const whole = host
    ? (axis === "width"
        ? host.getBoundingClientRect().width
        : host.getBoundingClientRect().height) / zoom
    : size;
  return lengthFromPixels(size, spacingUnit(element), whole);
}
