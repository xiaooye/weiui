/*
 * `@weiui/genui/layout`: a node's layout as data and as CSS, framework-neutral, for whatever prints
 * a document in another runtime (the Composer's exports) the way the React renderer draws it:
 *
 *   const parent = flowOf(parentEntry?.flow, parentProps); // the root's parent: flowOf(undefined, {})
 *   const css = layoutStyle(node.layout, parent.flow, {
 *     wrap: parent.wrap,
 *     absoluteChild: children.some((child) => child.layout?.position === "absolute"),
 *   });
 *
 * Kept off the root entry: a host that does not print layouts never bundles `layoutStyle`.
 */

export { type LayoutProps, layoutProps } from "./props";
export {
  boxlessReason,
  type FlowKind,
  flowOf,
  type GenLayout,
  isMovedLayoutKey,
  LAYOUT_KEYS,
  LAYOUT_MAX_LAYER,
  LAYOUT_MAX_SPAN,
  LAYOUT_MAX_UNITS,
  type LayoutAlign,
  type LayoutCheckOptions,
  type LayoutFlow,
  type LayoutLength,
  type LayoutProblem,
  type LayoutSides,
  type LayoutSize,
  MOVED_TO_PROPS,
  type MovedLayoutKey,
  movedProblem,
  type NodeFlow,
  validateLayout,
} from "./rules";
export { type LayoutContext, type LayoutStyle, layoutLength, layoutStyle } from "./style";
