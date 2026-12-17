import type { CollectionItem } from "@weiui/core";
import { Comment, type Component, isVNode, type VNode } from "vue";

/** A slot's output: vnodes, nested arrays of them, text, or nothing. */
type Rendered = unknown;

function slotOf(node: VNode): (() => Rendered) | undefined {
  const { children } = node;
  if (typeof children === "function") return children as () => Rendered;
  if (children !== null && typeof children === "object" && !Array.isArray(children)) {
    const slot = (children as Record<string, unknown>).default;
    if (typeof slot === "function") return slot as () => Rendered;
  }
  return undefined;
}

/**
 * The vnodes of `parts` among what a slot rendered, in order: looking into elements, fragments and
 * the default slot of any other component. The slots looked into are run again when their own
 * component renders, as a render function's slots may be.
 */
export function findParts(rendered: Rendered, parts: readonly Component[], out: VNode[] = []) {
  if (Array.isArray(rendered)) for (const node of rendered) findParts(node, parts, out);
  else if (isVNode(rendered)) {
    if (parts.includes(rendered.type as Component)) out.push(rendered);
    else if (Array.isArray(rendered.children)) findParts(rendered.children, parts, out);
    else if (typeof rendered.type === "object") findParts(slotOf(rendered)?.(), parts, out);
  }
  return out;
}

/** The text a slot rendered, as it reads. */
export function textOf(rendered: Rendered): string {
  if (typeof rendered === "string" || typeof rendered === "number") return String(rendered);
  if (Array.isArray(rendered)) return rendered.map(textOf).join("");
  if (!isVNode(rendered) || rendered.type === Comment) return "";
  if (typeof rendered.children === "string") return rendered.children;
  if (Array.isArray(rendered.children)) return textOf(rendered.children);
  return textOf(slotOf(rendered)?.());
}

/** Whether a vnode's boolean prop is on: `<X disabled>` passes `""`. */
export const isOn = (value: unknown) => value !== undefined && value !== false && value !== null;

/**
 * The items of a listbox, as its root declares them: each `item` part's `value`, `disabled`, and
 * label — what its content reads, else its value.
 */
export function declaredItems(rendered: Rendered, item: Component): CollectionItem[] {
  return findParts(rendered, [item]).map((node) => {
    const value = String(node.props?.value ?? "");
    const label = textOf(slotOf(node)?.()).trim() || value;
    return isOn(node.props?.disabled) ? { value, label, disabled: true } : { value, label };
  });
}
