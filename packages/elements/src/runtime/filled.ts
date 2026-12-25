/*
 * A list whose entries hold what the page gives for each (a blueprint's default slot in an `each`):
 * the element's `content`, a function of what the entry is.
 */
import type { Inst, Place, X } from "./element.js";
import { same } from "./same.js";

/** The node of each entry of a part's lists, by the list's place and the entry's key. */
const shown = new WeakMap<Inst, Map<string, Map<string, Node>>>();

/**
 * Renders each entry, by its key. What stands for an entry the list has no more goes before the
 * others are placed, so that those stay where they are: a move takes the page's own elements in
 * them off it and puts them on again.
 */
export function entries(
  x: X,
  pl: Place,
  place: string,
  of: readonly (readonly [key: string, render: () => void])[],
): void {
  const lists = shown.get(x.n) ?? new Map<string, Map<string, Node>>();
  shown.set(x.n, lists);
  const wanted = new Set(of.map(([key]) => key));
  for (const [key, node] of lists.get(place) ?? [])
    if (!wanted.has(key)) node.parentNode?.removeChild(node);
  const now = new Map<string, Node>();
  for (const [key, render] of of) {
    render();
    if (pl.k) now.set(key, pl.k);
  }
  lists.set(place, now);
}

/** What an entry's element holds, and what it was given for. */
const filled = new WeakMap<
  Node,
  { readonly by: unknown; readonly scope: object; readonly nodes: readonly Node[] }
>();

/** What `content` gave, as nodes: those of a fragment, a node, text; none for nothing. */
function nodesOf(given: unknown, page: Document): Node[] {
  if (given === undefined || given === null || typeof given === "boolean") return [];
  if (typeof given !== "object") return [page.createTextNode(String(given))];
  if (Array.isArray(given)) return given.flatMap((each) => nodesOf(each, page));
  const node = given as Node;
  return node.nodeType === 11 ? Array.from(node.childNodes) : [node];
}

/** The content of one entry: asked for again only for another function, or another scope. */
export function fill(x: X, pl: Place, scope: Readonly<Record<string, unknown>>): void {
  const by: unknown = x.p("content");
  let held = filled.get(pl.c);
  if (held?.by !== by || !same(held?.scope, scope)) {
    const nodes =
      typeof by === "function" ? nodesOf(by.call(undefined, scope), x.s.h.ownerDocument) : [];
    for (const node of held?.nodes ?? [])
      if (!nodes.includes(node) && node.parentNode === pl.c) pl.c.removeChild(node);
    for (const node of nodes) pl.c.insertBefore(node, pl.k ? pl.k.nextSibling : pl.c.firstChild);
    held = { by, scope, nodes };
    filled.set(pl.c, held);
  }
  pl.k = held?.nodes.at(-1) ?? pl.k;
}
