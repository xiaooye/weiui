/*
 * A root shown where Core has the page's toasts (a part's `host`): in an element made there, which
 * an open modal takes in, while `<wui-x>`, the page's to keep where it was written, is hidden.
 * Where they stay as written (`toastPlace`), `<wui-x>` is that element, as any other root's is.
 */
import { toastPlace } from "@weiui/core";
import { standsFor } from "./context.js";
import { type Place, w, type X } from "./element.js";
import { type El, el } from "./render.js";

/** The attributes written on `<wui-x>` that say something of it alone, or of where it was written. */
const OWN = new Set(["hidden", "id", "inert", "slot"]);

/** The others, as the element made there was last given them. */
const taken = new WeakMap<Element, ReadonlyMap<string, string>>();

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
      x.n.o = node;
      const had = taken.get(node) ?? new Map<string, string>();
      const given = new Map(
        Array.from(h.attributes, ({ name, value }) => [name, value] as const).filter(
          ([name]) => !OWN.has(name),
        ),
      );
      for (const name of had.keys()) if (!given.has(name)) node.removeAttribute(name);
      // Once: the elements around the modal it is in hear of it, and have it render again.
      for (const [name, value] of given)
        if (had.get(name) !== value) node.setAttribute(name, value);
      taken.set(node, given);
      write?.(node);
    },
    kids,
  );
}
