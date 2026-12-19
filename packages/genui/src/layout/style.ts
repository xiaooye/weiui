/*
 * A layout as CSS declarations, for the parent at hand: the one place its meaning is written, so
 * that every renderer and every exported runtime prints the same box. Logical properties only, so
 * a right-to-left page mirrors it. Framework-neutral: property names as CSS writes them.
 */

import type { GenLayout, LayoutFlow, LayoutLength, LayoutSides } from "./rules";

/** CSS property → value, in the order they apply (a later one refines an earlier one). */
export type LayoutStyle = Readonly<Record<string, string>>;

export interface LayoutContext {
  /** The parent's line wraps (a Stack with `wrap`): a filling child grows from its content's size. */
  readonly wrap?: boolean;
  /** The node's own flow, when it lays out children: where `alignItems` and `justify` apply. */
  readonly flow?: LayoutFlow;
  /** A child of the node is positioned: the node is the box it is placed against. */
  readonly absoluteChild?: boolean;
}

/** A length as CSS: spacing units through the token, a percentage as written. */
export function layoutLength(value: LayoutLength): string {
  if (typeof value === "string") return value;
  return value === 0 ? "0" : `calc(var(--wui-spacing-1) * ${value})`;
}

const INSET = {
  top: "inset-block-start",
  bottom: "inset-block-end",
  start: "inset-inline-start",
  end: "inset-inline-end",
} as const;
const PADDING = {
  top: "padding-block-start",
  bottom: "padding-block-end",
  start: "padding-inline-start",
  end: "padding-inline-end",
} as const;

function sides(
  out: Record<string, string>,
  value: LayoutSides,
  names: typeof INSET | typeof PADDING,
) {
  for (const side of ["top", "bottom", "start", "end"] as const) {
    const length = value[side];
    if (length !== undefined) out[names[side]] = layoutLength(length);
  }
}

/**
 * The declarations that give a node with `layout` its box in a `parent` of this flow. `fill` along
 * a row's or a column's axis grows it there, across it stretches it; in a block it is 100%, in a
 * grid it stretches in its cell. A positioned node is placed against its parent, sized as in a
 * block. An explicit `align` wins over what `fill` across the axis would set.
 */
export function layoutStyle(
  layout: GenLayout | undefined,
  parent: LayoutFlow,
  context: LayoutContext = {},
): LayoutStyle {
  const out: Record<string, string> = {};
  const box = layout ?? {};
  const positioned = box.position === "absolute";
  if (positioned) {
    out.position = "absolute";
    if (box.inset !== undefined) sides(out, box.inset, INSET);
    if (box.layer !== undefined) out["z-index"] = String(box.layer);
  } else if (context.absoluteChild === true) {
    out.position = "relative";
  }
  const flow: LayoutFlow = positioned ? "block" : parent;
  const main = flow === "row" ? "width" : flow === "column" ? "height" : undefined;
  for (const [key, property] of [
    ["width", "inline-size"],
    ["height", "block-size"],
  ] as const) {
    const value = box[key];
    if (value === undefined) continue;
    if (value !== "fill") {
      out[property] = value === "hug" ? "fit-content" : layoutLength(value);
      if (key === main) out.flex = "none";
    } else if (key === main) {
      // Grown from nothing, it shares the line; on a line that wraps, from its content's size.
      out.flex = context.wrap === true ? "1 1 auto" : "1 1 0";
      if (context.wrap !== true) out[`min-${property}`] = "0";
    } else if (flow === "block") {
      out[property] = "100%";
    } else if (flow === "grid") {
      out[key === "width" ? "justify-self" : "align-self"] = "stretch";
    } else {
      out["align-self"] = "stretch";
    }
  }
  for (const [key, property] of [
    ["minWidth", "min-inline-size"],
    ["maxWidth", "max-inline-size"],
    ["minHeight", "min-block-size"],
    ["maxHeight", "max-block-size"],
  ] as const) {
    const value = box[key];
    if (value !== undefined) out[property] = layoutLength(value);
  }
  if (box.align !== undefined && !positioned) {
    if (flow !== "block") out["align-self"] = box.align;
    // A block has no cross axis to align on: its margins place it in the inline direction.
    else if (box.align === "stretch") out["inline-size"] = "100%";
    else {
      out["margin-inline-start"] = box.align === "start" ? "0" : "auto";
      out["margin-inline-end"] = box.align === "end" ? "0" : "auto";
    }
  }
  if (box.span !== undefined && flow === "grid") {
    if (box.span.columns !== undefined) out["grid-column"] = `span ${box.span.columns}`;
    if (box.span.rows !== undefined) out["grid-row"] = `span ${box.span.rows}`;
  }
  if (box.padding !== undefined) {
    if (typeof box.padding === "object") sides(out, box.padding, PADDING);
    else out.padding = layoutLength(box.padding);
  }
  if (box.alignItems !== undefined) out["align-items"] = box.alignItems;
  if (box.justify !== undefined) {
    // In a grid, each child in its cell; "between" spaces a line apart, which a grid has not.
    if (context.flow === "grid") {
      if (box.justify !== "between") out["justify-items"] = box.justify;
    } else out["justify-content"] = box.justify === "between" ? "space-between" : box.justify;
  }
  return out;
}
