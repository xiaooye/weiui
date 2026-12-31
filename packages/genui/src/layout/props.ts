/*
 * A layout as component props, for output that carries no style: a child of a Stack is held by a
 * `StackItem`, a child of a Grid by a `GridItem`, and a container's padding is its own. What has no
 * such form is a problem, never a style.
 */

import type { GenLayout, LayoutLength, LayoutProblem, NodeFlow } from "./rules";
import { layoutLength } from "./style";

/** The spacing scale's steps: what a prop that takes spacing accepts. */
const STEPS: ReadonlySet<unknown> = new Set([
  0, 0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 5, 6, 8, 10, 12, 16, 20, 24,
]);

export interface LayoutProps {
  /** The item around the node, when its layout needs one. */
  readonly item?: {
    readonly component: "StackItem" | "GridItem";
    readonly props: Readonly<Record<string, string | number>>;
  };
  /** Props of the node itself (a container's padding). */
  readonly own: Readonly<Record<string, number | readonly [number, number]>>;
  readonly problems: readonly LayoutProblem[];
}

const NONE: LayoutProps = { own: {}, problems: [] };

/** `layout` in a `parent` of this flow, as props. */
export function layoutProps(layout: GenLayout | undefined, parent: NodeFlow): LayoutProps {
  if (layout === undefined) return NONE;
  const problems: LayoutProblem[] = [];
  const refuse = (path: string, hint: string) =>
    problems.push({ path, message: `layout.${path} has no component prop that says it.`, hint });
  const props: Record<string, string | number> = {};
  const own: Record<string, number | readonly [number, number]> = {};
  const { flow, wrap } = parent;
  const main = flow === "row" ? "width" : flow === "column" ? "height" : undefined;
  const scale = "Use a step of the spacing scale (0–6, 8, 10, 12, 16, 20, 24), hug or fill.";

  if (layout.position !== undefined) {
    refuse("position", "Use a component that places it (a Card's picture, an Image's children).");
    return { own, problems };
  }
  for (const key of ["width", "height"] as const) {
    const value = layout[key];
    if (value === undefined) continue;
    if (key === main) {
      if (value === "fill") Object.assign(props, { grow: 1, shrink: 1, basis: wrap ? "auto" : 0 });
      else if (value === "hug") Object.assign(props, { grow: 0, shrink: 0, basis: "auto" });
      else
        Object.assign(props, {
          grow: 0,
          shrink: 0,
          basis: STEPS.has(value) ? value : layoutLength(value),
        });
    } else if (flow === "block") {
      // A block already takes its parent's width.
      if (key !== "width" || value !== "fill") refuse(key, "Put it in a Stack or a Grid.");
    } else {
      const across = flow === "grid" && key === "width" ? "justifySelf" : "alignSelf";
      if (value === "fill") props[across] = "stretch";
      else if (value === "hug") props[across] = "start";
      else refuse(key, "Let its Stack or Grid size it: hug or fill, or the Grid's columns.");
    }
  }
  for (const key of ["minWidth", "maxWidth", "minHeight", "maxHeight"] as const) {
    if (layout[key] !== undefined) refuse(key, "Use a Container's maxWidth, or a Grid's columns.");
  }
  if (layout.align !== undefined) {
    if (flow !== "block") props.alignSelf = layout.align;
    else if (layout.align !== "stretch") refuse("align", "Put it in a Stack.");
  }
  if (layout.span?.columns !== undefined) props.columnSpan = layout.span.columns;
  if (layout.span?.rows !== undefined) props.rowSpan = layout.span.rows;
  if (layout.padding !== undefined) {
    const step = (value: LayoutLength | undefined) => (value ?? 0) as number;
    const sides =
      typeof layout.padding === "object"
        ? layout.padding
        : {
            top: layout.padding,
            bottom: layout.padding,
            start: layout.padding,
            end: layout.padding,
          };
    if (Object.values(sides).some((value) => !STEPS.has(value))) refuse("padding", scale);
    else {
      for (const [prop, from, to] of [
        ["paddingInline", sides.start, sides.end],
        ["paddingBlock", sides.top, sides.bottom],
      ] as const) {
        if (from === undefined && to === undefined) continue;
        own[prop] = from === to ? step(from) : [step(from), step(to)];
      }
    }
  }
  if (Object.keys(props).length === 0) return { own, problems };
  return {
    item: { component: flow === "grid" ? "GridItem" : "StackItem", props },
    own,
    problems,
  };
}
