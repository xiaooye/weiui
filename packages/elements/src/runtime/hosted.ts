/*
 * A root shown where Core has the page's toasts (a part's `host`): in an element made there, which
 * an open modal takes in, while `<wui-x>`, the page's to keep where it was written, is hidden.
 * Where they stay as written (`toastPlace`), `<wui-x>` is that element, as any other root's is.
 */
import { toastPlace } from "@weiui/core";
import { standsFor } from "./context.js";
import { type Place, w, type X } from "./element.js";
import { type El, el } from "./render.js";

/** The attributes written on `<wui-x>` that say something of it alone. */
const OWN = new Set(["hidden", "id", "slot"]);

/** The names of the others, which the element made there has as well. */
const taken = new WeakMap<Element, readonly string[]>();

/** Renders a root's own element (`el`) there. */
export function hosted(
  x: X,
  pl: Place,
  key: string,
  e: El,
  write?: (node: Element) => void,
  kids?: (pl: Place) => void,
): void {
  const { h } = x.s;
  const c = toastPlace(h);
  if (c === undefined) {
    el(x, pl, key, e, write, kids);
    return;
  }
  w(x, h, { attributes: { hidden: true } }, []);
  const made = x.n.m.get(key);
  el(
    x,
    // Left where it is once made: moved, the toasts in it would come in again.
    { c, k: made?.parentNode === c ? made.previousSibling : c.lastChild, m: true },
    key,
    e,
    (node) => {
      standsFor.set(node, h);
      const given = Array.from(h.attributes).filter(({ name }) => !OWN.has(name));
      for (const name of taken.get(node) ?? [])
        if (!h.hasAttribute(name)) node.removeAttribute(name);
      for (const { name, value } of given) node.setAttribute(name, value);
      taken.set(
        node,
        given.map(({ name }) => name),
      );
      write?.(node);
    },
    kids,
  );
}
