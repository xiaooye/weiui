/** `partId`: an ID of a part's own instance, made once from the element's, kept while the part is. */
import type { X } from "./element.js";

/** How many part IDs each element has made: the same HTML upgrades to the same IDs. */
const counts = new WeakMap<object, number>();
/** Where a part keeps its own ID among its own values: no name a plan gives. */
const PART_ID = " id";

export function pid(x: X): string {
  const id = x.n.v.get(PART_ID);
  if (typeof id === "string") return id;
  const count = (counts.get(x.s) ?? 0) + 1;
  counts.set(x.s, count);
  const made = `${x.s.id()}-${x.n.d.n}-${count}`;
  x.n.v.set(PART_ID, made);
  return made;
}
