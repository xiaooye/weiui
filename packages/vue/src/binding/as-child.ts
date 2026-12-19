/*
 * `asChild`: a module of its own, so that a component that takes it (a button) brings no other
 * part of the slots' reading with it.
 */
import { Comment, cloneVNode, Fragment, isRef, isVNode, mergeProps, type VNode } from "vue";

/** A slot's output: vnodes, nested arrays of them, text, or nothing. */
type Rendered = unknown;

/** A slot's output as one flat list, fragments opened. */
export function flatten(rendered: Rendered): Rendered[] {
  if (Array.isArray(rendered)) return rendered.flatMap(flatten);
  if (isVNode(rendered) && rendered.type === Fragment && Array.isArray(rendered.children))
    return flatten(rendered.children);
  return [rendered];
}

/**
 * The consumer's single child element, with a part's props merged onto it (`asChild`): its own
 * content stays; classes join, listeners both run, ID lists join, and the child's own attributes win.
 */
export function asChild(rendered: Rendered, props: Record<string, unknown> | null): VNode | null {
  const [child] = flatten(rendered).filter(
    (node): node is VNode => isVNode(node) && node.type !== Comment,
  );
  if (child === undefined) return null;
  const own = (child.props ?? {}) as Record<string, unknown>;
  const merged = mergeProps(props ?? {}, own);
  // The lists of IDs that name or describe it join: the child's first, then the part's.
  for (const name of ["aria-describedby", "aria-labelledby"]) {
    const joined = [own[name], props?.[name]].filter((each) => typeof each === "string" && each);
    if (joined.length > 0) merged[name] = [...new Set(joined)].join(" ");
  }
  // The part's ref holds an element (a trigger an overlay is placed against): on a component — a
  // Button in place of the part's own button — it would hold the component, so it holds the
  // element the component renders instead.
  if (typeof child.type !== "string" && props?.ref !== undefined)
    merged.ref = elementRef(props.ref);
  // Its props go once, merged: the child's own are among them.
  return cloneVNode({ ...child, props: null } as VNode, merged, true);
}

/** The element a ref is given: itself, or the root element of the component it is given. */
function elementOf(value: unknown): Element | null {
  const node =
    value !== null && typeof value === "object" && "$el" in value
      ? (value as { $el: unknown }).$el
      : value;
  return typeof Element !== "undefined" && node instanceof Element ? node : null;
}

/** `ref`, a ref object or a function, as one that is given an element (or `null`). */
function elementRef(ref: unknown): (value: unknown) => void {
  return (value) => {
    const element = elementOf(value);
    if (isRef(ref)) ref.value = element;
    else if (typeof ref === "function") ref(element);
  };
}
