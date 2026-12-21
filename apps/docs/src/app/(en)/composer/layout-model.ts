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
  LAYOUT_MAX_UNITS,
  type LayoutFlow,
  type LayoutLength,
  type LayoutSize,
} from "@weiui/genui/layout";
import { parentGives } from "./resize-model";

/** One spacing unit in pixels, as `--wui-spacing-1` is by default: what the fields show beside units. */
export const UNIT_PX = 4;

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
  if (units <= LAYOUT_MAX_UNITS) return units;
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

/** How a node's parent lays it out: its flow, and its props (`alignItems`, a grid's `justifyItems`). */
export interface InParent {
  readonly flow: LayoutFlow;
  readonly props?: Readonly<Record<string, unknown>>;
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
    const link = {
      layout,
      flow: inParent.flow,
      ...(inParent.props && { parentProps: inParent.props }),
    };
    if (parentGives(link, key)) patch[key] = lengthFromPixels(size, measure.unit, whole);
  }
  return patch as LayoutPatch;
}

/** The patch that puts a positioned node back in its parent's flow. */
export const flowPatch: LayoutPatch = { position: null, inset: null, layer: null };

export type PadPlace = "start" | "center" | "end";
export const PAD_PLACES: readonly PadPlace[] = ["start", "center", "end"];

/** The props a container's alignment pad writes: one places its children along the inline axis
 * (the pad's columns), one along the block axis (its rows). */
export interface PadKeys {
  readonly inline: string;
  readonly block: string;
}

const fieldOf = (component: Component, key: string): Field | undefined =>
  catalog[component].fields.find((field) => field.key === key);

/** The values a prop of a component takes, from its type in the catalog. */
export function optionsOf(component: Component, key: string): readonly (string | number)[] {
  const type = fieldOf(component, key)?.type;
  return (
    (type?.type === "string" || type?.type === "integer" || type?.type === "number"
      ? type.enum
      : undefined) ?? []
  );
}

/**
 * Which props a container's pad writes, from its catalog entry. The pad's cells are where the
 * children are drawn in the container, in its writing direction: columns inline start to end,
 * rows top to bottom. A stack places its children along its main axis with `justifyContent` and
 * across it with `alignItems`; a row's main axis is inline, a column's is the block axis. A grid
 * places each in its cell, `justifyItems` inline and `alignItems` down. The `-reverse` directions
 * change nothing: their values are CSS box alignment's `start` and `end`, the writing mode's edges
 * and not the flex line's (`flex-start`), so a reversed row packed at `start` is drawn at the inline
 * start like any row (Chromium, Firefox and WebKit draw it so; e2e/composer-layout.spec.ts measures
 * it); right to left, the inline start is the right. A prop the component does not have with
 * `start`, `center` and `end`: no pad.
 */
export function padKeysOf(node: DesignNode): PadKeys | undefined {
  const kind = catalog[node.component].flow;
  const { flow } = flowIn(node);
  const keys: PadKeys | undefined =
    kind === "grid"
      ? { inline: "justifyItems", block: "alignItems" }
      : kind === "stack"
        ? flow === "row"
          ? { inline: "justifyContent", block: "alignItems" }
          : { inline: "alignItems", block: "justifyContent" }
        : undefined;
  if (!keys) return undefined;
  const places = (key: string) =>
    PAD_PLACES.every((place) => optionsOf(node.component, key).includes(place));
  return places(keys.inline) && places(keys.block) ? keys : undefined;
}

/** A cell of the pad (its row top to bottom, its column start to end) as the props it sets. */
export function padValues(
  keys: PadKeys,
  row: PadPlace,
  column: PadPlace,
): Record<string, PadPlace> {
  return { [keys.inline]: column, [keys.block]: row };
}

/** The pad's cell a container's props are at, when both its values are ones the pad has. */
export function padCellOf(
  keys: PadKeys,
  props: Readonly<Record<string, unknown>> | undefined,
): { row: PadPlace; column: PadPlace } | undefined {
  const place = (value: unknown) => PAD_PLACES.find((each) => each === value);
  const row = place(props?.[keys.block]);
  const column = place(props?.[keys.inline]);
  return row && column ? { row, column } : undefined;
}

/**
 * What else the pad offers, read from the two props' values in the catalog: every value that is not
 * a cell (a stack's `space-between`, `space-around`, `space-evenly`; `stretch`; `baseline`), with
 * the props that take it — the pad writes it to each of them.
 */
export function padExtrasOf(
  component: Component,
  keys: PadKeys,
): readonly { readonly value: string; readonly keys: readonly string[] }[] {
  const out = new Map<string, string[]>();
  for (const key of [keys.inline, keys.block])
    for (const value of optionsOf(component, key))
      if (typeof value === "string" && !PAD_PLACES.some((place) => place === value))
        out.set(value, [...(out.get(value) ?? []), key]);
  return [...out].map(([value, each]) => ({ value, keys: each }));
}

/** The prop commands that give a node's props these values (`undefined` removes one); unchanged ones are left out. */
export function propCommands(
  node: DesignNode,
  values: Readonly<Record<string, Value | undefined>>,
): Command[] {
  return Object.entries(values)
    .filter(([key, value]) => node.props?.[key] !== value)
    .map(([key, value]) => ({
      type: "prop",
      id: node.id,
      key,
      ...(value === undefined ? {} : { value }),
    }));
}

/** What a stack's `wrap` prop is set to when it wraps and when it does not, from its values. */
export const WRAP_KEY = "wrap";
export function wrapToggleOf(
  node: DesignNode,
): { readonly on: boolean; readonly next: Value | undefined } | undefined {
  const field = fieldOf(node.component, WRAP_KEY);
  const values = optionsOf(node.component, WRAP_KEY);
  if (!field || !values.includes("wrap") || !values.includes("nowrap")) return undefined;
  const now = node.props?.[WRAP_KEY] ?? field.default ?? "nowrap";
  const on = now !== "nowrap";
  const off = field.default === "nowrap" ? undefined : "nowrap";
  return { on, next: on ? off : "wrap" };
}

/** The `direction` that draws a stack's children the other way along its axis, when it has one. */
export function reversedOf(
  node: DesignNode,
): { readonly on: boolean; readonly next: string } | undefined {
  const now = node.props?.[DIRECTION_KEY] ?? fieldOf(node.component, DIRECTION_KEY)?.default;
  const values = optionsOf(node.component, DIRECTION_KEY);
  if (typeof now !== "string") {
    // Unset: the stack's own axis, a column (`flowOf`).
    return values.includes("column-reverse") ? { on: false, next: "column-reverse" } : undefined;
  }
  const on = now.endsWith("-reverse");
  const next = on ? now.slice(0, -"-reverse".length) : `${now}-reverse`;
  return values.includes(next) ? { on, next } : undefined;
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

/** Why a container cannot be turned into another arrangement, or the command that turns it. */
export type Rearranged =
  | { readonly commands: readonly Command[]; readonly select: string }
  | { readonly blocked: "same" | "unsupported" };

/**
 * The command that lays a container's children out the other way: within one component, its
 * `direction` prop; between a stack and a grid, a `replace` of its component in place (the root's
 * too), with the props both have; the engine leaves out what the new one refuses of its layout.
 * One command: one step of the history, and the node keeps its id.
 */
export function rearrange(doc: Document, id: string, to: Arrangement): Rearranged {
  const node = doc.nodes.find((each) => each.id === id);
  const now = node ? arrangementOf(node) : undefined;
  if (!node || now === undefined) return { blocked: "unsupported" };
  if (now === to) return { blocked: "same" };
  const kind: FlowKind = to === "grid" ? "grid" : "stack";
  if (catalog[node.component].flow === kind) {
    const field = fieldOf(node.component, DIRECTION_KEY);
    const allowed = field?.type.type === "string" ? field.type.enum : undefined;
    if (!allowed?.includes(to)) return { blocked: "unsupported" };
    const turned = { ...node, props: { ...node.props, [DIRECTION_KEY]: to } };
    return {
      commands: [
        { type: "prop", id, key: DIRECTION_KEY, value: to },
        ...propCommands(node, carryAlignment(node, turned)),
      ],
      select: id,
    };
  }
  const target = flowComponent(kind);
  if (!target) return { blocked: "unsupported" };
  const props: Record<string, Value> = {};
  for (const field of catalog[target].fields) {
    const value = node.props?.[field.key];
    if (value !== undefined && field.key !== DIRECTION_KEY) props[field.key] = value;
  }
  const columns = fieldOf(target, "columns");
  if (columns && (columns.type.type === "integer" || columns.type.type === "number")) {
    const low = Math.max(2, columns.type.minimum ?? 1);
    const high = columns.type.maximum ?? 12;
    props.columns = Math.min(high, Math.max(low, childrenOf(node).length));
  }
  const direction = fieldOf(target, DIRECTION_KEY);
  if (direction?.type.type === "string" && direction.type.enum?.includes(to))
    props[DIRECTION_KEY] = to;
  const carried = carryAlignment(node, { ...node, component: target, props });
  for (const [key, value] of Object.entries(carried)) {
    if (value === undefined) delete props[key];
    else props[key] = value;
  }
  return { commands: [{ type: "replace", id, component: target, props }], select: id };
}

/**
 * The alignment props a container has once it lays its children out another way, so the children
 * stay where the pad shows them: a cell's `start`, `center` or `end` moves to the prop that places
 * them on the same side now (a row's `justifyContent` is a column's `alignItems`); a value with no
 * cell (`space-between`, `stretch`, `baseline`) stays on its prop when that prop places the children
 * still and takes it. `undefined` removes a prop.
 */
export function carryAlignment(
  from: DesignNode,
  to: DesignNode,
): Record<string, Value | undefined> {
  const before = padKeysOf(from);
  const after = padKeysOf(to);
  const out: Record<string, Value | undefined> = {};
  if (!before) return out;
  for (const key of [before.inline, before.block]) out[key] = undefined;
  if (!after) return out;
  const takes = (key: string, value: Value | undefined) =>
    value !== undefined && optionsOf(to.component, key).includes(value as string | number);
  const isPlace = (value: Value | undefined) => PAD_PLACES.some((place) => place === value);
  for (const key of [before.inline, before.block]) {
    const value = from.props?.[key];
    if (!isPlace(value) && (key === after.inline || key === after.block) && takes(key, value))
      out[key] = value;
  }
  for (const axis of ["inline", "block"] as const) {
    const value = from.props?.[before[axis]];
    if (isPlace(value) && out[after[axis]] === undefined && takes(after[axis], value))
      out[after[axis]] = value;
  }
  return out;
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

/**
 * One spacing unit in CSS pixels on the canvas, as `spacingUnit` measures it in the drawn design
 * (whose theme may change it); `UNIT_PX` when no design is drawn to measure.
 */
export function canvasUnit(root: ParentNode = document): number {
  const design = root.querySelector<HTMLElement>(".wc-design");
  return design ? spacingUnit(design) : UNIT_PX;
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
    { flow: flowIn(parent).flow, ...(parent?.props ? { props: parent.props } : {}) },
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
