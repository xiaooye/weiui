import type { WeiEventHandler } from "@weiui/core";
import { cloneElement, forwardRef, isValidElement, type ReactNode, type Ref, useMemo } from "react";
import { composeHandlers, contextDefaults, type Handler } from "./dom-props";
import { mergeRefs } from "./merge-refs";

export interface SlotProps {
  /** The one element that takes on the part's props. */
  children?: ReactNode;
  [prop: string]: unknown;
}

const HANDLER = /^on[A-Z]/;
/** ID lists the part and the child each add to: both are kept, the child's first. */
const ID_LISTS = new Set(["aria-describedby", "aria-labelledby"]);

/**
 * What a part with `asChild` renders in place of its own element: its single child element, with
 * the part's props merged on. The child's own props win, except that handlers for the same event
 * are composed (the child's first, and its `preventDefault` stops the part's), `style` objects are
 * merged, `className`s are joined, the IDs of `aria-describedby` and `aria-labelledby` are both
 * kept, and refs are both kept.
 */
export const Slot = forwardRef<HTMLElement, SlotProps>(({ children, ...slotProps }, ref) => {
  const child = isValidElement<Record<string, unknown>>(children) ? children : null;
  const childRef = child?.props.ref as Ref<HTMLElement> | undefined;
  const setRef = useMemo(() => mergeRefs<HTMLElement>(ref, childRef), [ref, childRef]);
  if (!child) {
    throw new Error("`asChild` needs a single React element as its child");
  }

  const merged: Record<string, unknown> = { ...slotProps };
  for (const [name, value] of Object.entries(child.props)) {
    const own = merged[name];
    if (name === "ref" || (value === undefined && name in merged)) continue;
    if (HANDLER.test(name) && typeof value === "function" && typeof own === "function") {
      merged[name] = composeHandlers(value as Handler, own as WeiEventHandler);
    } else if (name === "style" && own && value) {
      merged[name] = { ...(own as object), ...(value as object) };
    } else if (name === "className" && typeof own === "string" && typeof value === "string") {
      merged[name] = `${own} ${value}`;
    } else if (ID_LISTS.has(name) && typeof own === "string" && typeof value === "string") {
      merged[name] = [...new Set(`${value} ${own}`.split(/\s+/).filter(Boolean))].join(" ");
    } else {
      merged[name] = value;
    }
  }
  const handler = merged.onContextMenu as Handler | undefined;
  if (handler && typeof child.type !== "string") {
    const defaults = contextDefaults.get(slotProps.onContextMenu as Handler);
    if (defaults) {
      // Give each cloned child its own key, even when the slot's handler was not composed.
      const forward: Handler = (event) => handler(event);
      merged.onContextMenu = forward;
      contextDefaults.set(
        forward,
        defaults.filter(([name]) => child.props[name] === undefined),
      );
    }
  }
  return cloneElement(child, { ...merged, ref: setRef });
});
Slot.displayName = "Slot";
