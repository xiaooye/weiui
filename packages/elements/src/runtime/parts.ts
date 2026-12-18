/*
 * The parts beyond the root, for a family whose plan has them (its table's `pd`): found among the
 * consumer's nodes by their `data-part`, kept in page order, each with the part around it that
 * gives what it reads (`item`).
 */
import { type Inst, ownerOf, type Part, type State } from "./element.js";
import { consumerAttribute } from "./patch.js";

/** The order two nodes have in the page. */
export const byPlace = (a: Node, b: Node) =>
  a === b ? 0 : a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1;

/** Finds the parts; returns whether any came or went. */
export function discover(s: State): boolean {
  const found = new Map<Element, Part>();
  let changed = false;
  for (const node of Array.from(s.h.querySelectorAll("[data-part]"))) {
    const part = s.f.parts?.[consumerAttribute(node, "data-part") ?? ""];
    if (part && ownerOf(node, consumerAttribute(node, "data-part")) === s.h) found.set(node, part);
  }
  // Parts gone, or marked as another part now: everything written on them is taken off.
  for (const [node, n] of [...s.I])
    if (n !== s.r && found.get(node) !== n.d) {
      s.rl(n, true);
      s.I.delete(node);
      changed = true;
    }
  for (const [node, part] of found)
    if (!s.I.has(node)) {
      s.a(part, node as HTMLElement);
      changed = true;
    }
  const ordered = [...s.I].sort(([a], [b]) => byPlace(a, b));
  s.I.clear();
  for (const [node, n] of ordered) s.I.set(node, n);
  // Each part inside a part that provides what it reads: the nearest such part is its provider.
  for (const n of s.I.values()) {
    n.u = undefined;
    if (n.d.w)
      for (let up = n.e.parentElement; up && up !== s.h; up = up.parentElement)
        if ([n.d.w].flat().includes(s.I.get(up)?.d.n as string)) {
          n.u = s.I.get(up);
          break;
        }
  }
  return changed;
}

/** The instances of the part `name`, in document order, inside `within` if given. */
export const of = (s: State, name: string, within?: Element): Inst[] =>
  [...s.I.values()].filter((n) => n.d.n === name && (!within || within.contains(n.e)));
