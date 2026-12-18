/*
 * A registry (`registry`, `registeredAt`): the parts that register with a part around them, in
 * page order — elements of a kind, under the nearest owner.
 */
import type { X } from "./element.js";

/** What registers with an owner: a selector, and the kind each match is. */
export type Members = readonly (readonly [selector: string, kind: string])[];

function members(owner: Element, own: string, of: Members): [Element, string][] {
  const found: [Element, string][] = [];
  for (const node of Array.from(owner.querySelectorAll(of.map(([selector]) => selector).join(","))))
    if (node.parentElement?.closest(own) === owner)
      for (const [selector, kind] of of)
        if (node.matches(selector)) {
          found.push([node, kind]);
          break;
        }
  return found;
}

/** The kinds registered with the part (`owner` matches it), in page order. */
export const registry = (x: X, own: string, of: Members) =>
  members(x.n.e, own, of).map(([, kind]) => kind);

/** The kinds registered with the nearest owner around the part, in page order. */
export function registryAround(x: X, own: string, of: Members): string[] {
  const owner = x.n.e.parentElement?.closest(own);
  return owner ? members(owner, own, of).map(([, kind]) => kind) : [];
}

/** Where the part is in the registry of the nearest owner around it: -1 with none. */
export function registeredAt(x: X, own: string, of: Members): number {
  const owner = x.n.e.parentElement?.closest(own);
  if (!owner) return -1;
  return members(owner, own, of).findIndex(([node]) => node === x.n.e);
}
