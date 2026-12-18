/*
 * Rendering a plan's nodes over the consumer's: each helper is one kind of node, imported by a
 * family module only where its plan has that kind. A plan element matches a consumer's node, is
 * transparent (the consumer's content stands in for it), or is made by the element when nothing
 * of the consumer's goes in it; a slot is the consumer's content where it wrote some; a branch not
 * taken hides the consumer's nodes and drops the made ones.
 */
import {
  CONTAINERS,
  isGen,
  kebab,
  type Match,
  madeText,
  type Part,
  type Place,
  w,
  X,
} from "./element.js";
import { GENERATED } from "./patch.js";

/** A plan element that is not the part's only one: how it is found, and what decides it is made. */
export interface El {
  /**
   * Its tag where it is not its match's: the tag its props give (`h{level}`), or `0`, the
   * consumer's single child.
   */
  readonly t?: ((x: X) => string) | 0;
  readonly m: Match;
  /** The plan elements inside it, and its slots: the consumer's, if any, mean it is not made. */
  readonly q?: readonly Match[];
  readonly sl?: readonly string[];
  /** It holds the part's own element (a heading around it): never made, never matched. */
  readonly ho?: 1;
  /** The name the plan gives it (`ref`). */
  readonly r?: string;
}

/** The node an own element of the plan is: the element itself for a root's plain tag. */
function own(x: X, m: Match): Element | null {
  if (x.n !== x.s.r) return x.n.e;
  return CONTAINERS.test(m[0]) ? x.s.h : x.s.m(x.n, m, x.n.c);
}

/**
 * Renders a plan element: `write` writes its props on the node it is; `kids` renders what it
 * holds, into it, or in its place where it is transparent.
 */
export function el(
  x: X,
  pl: Place,
  key: string,
  e: El,
  write?: (node: Element) => void,
  kids?: (pl: Place) => void,
): void {
  const { s, n } = x;
  let node: Element | null = null;
  let made = pl.m;
  if (e.t === 0) {
    // The consumer's own child: never made; its first element of the consumer's, if any.
    if (made) return;
    // A part's own (a tooltip's trigger) is the part's node, whatever its tag.
    node =
      e.m[2] && x.n !== s.r
        ? x.n.e
        : (Array.from((pl.c as Element).children).find(
            (child) => !isGen(child) && !s.I.has(child),
          ) ?? null);
    if (node && e.m[2]) n.o = node;
  } else if (!made) {
    if (e.m[2]) node = own(x, e.m);
    else if (!e.ho) node = s.m(n, e.m, n.c) ?? beside(x, e.m);
    if (node) {
      if (e.m[2]) n.o = node;
    } else if (!e.m[2] && !e.ho)
      // An element no consumer wrote is made when nothing of the consumer's goes in it.
      made = !e.q?.some((m) => s.m(n, m, n.c)) && !e.sl?.some((name) => slotted(x, name));
    else if (e.m[2] && n === s.r && !CONTAINERS.test(e.m[0]))
      // The root's own element (a source card's link) where the element holds nothing of the
      // consumer's: made, as nothing of theirs would have to move into it.
      made = !Array.from(s.h.childNodes).some((child) => !isGen(child) && hasContent(child));
  }
  if (!node && !made) {
    // Transparent: what the plan names (`ref`) is the node its content is in.
    if (e.r && pl.c.nodeType === 1) {
      n.r.set(e.r, pl.c as Element);
      s.R.set(e.r, pl.c as Element);
    }
    kids?.(pl);
    return;
  }
  const tag = e.t ?? e.m[0];
  node ??= make(x, pl, key, () =>
    s.h.ownerDocument.createElement(typeof tag === "function" ? tag(x) : String(tag)),
  ) as Element;
  // Its own element, made (a source card's link) — not another part's, used inside (a spinner).
  if (e.m[2] && made && !pl.m) n.o = node;
  n.c.add(node);
  write?.(node);
  if (e.r) {
    n.r.set(e.r, node);
    s.R.set(e.r, node);
  }
  kids?.({ c: node, k: null, m: made });
  advance(pl, node);
}

/** The nodes `make` made: the ones rendering places. */
const keyed = new WeakSet<Node>();

/** A node the element makes, kept by `key` across renders, put after the cursor. */
export function make(x: X, pl: Place, key: string, create: () => Node): Node {
  let node = x.n.m.get(key);
  if (!node) {
    node = create();
    if (node.nodeType === 1) (node as Element).setAttribute(GENERATED, "");
    else madeText.add(node);
    keyed.add(node);
    x.n.m.set(key, node);
  }
  x.n.k.add(key);
  const before = pl.k ? pl.k.nextSibling : pl.c.firstChild;
  // Already where it goes (the cursor is it, or it stands right before what follows): moved
  // nowhere, as a move is a mutation the element would hear and render again for.
  const placed =
    node === before || node === pl.k || (node.parentNode === pl.c && node.nextSibling === before);
  if (!placed && !passMade(pl.c, before, node)) pl.c.insertBefore(node, before);
  return node;
}

/**
 * Where only nodes the element made stand between the cursor (`before`) and `node`, already in
 * the container: those move after it, and `node` stays where it is — moving a node takes its
 * focus away (a jump field typed in, as the page items before it change).
 */
function passMade(parent: Node, before: Node | null, node: Node): boolean {
  if (before === null || node.parentNode !== parent) return false;
  const between: Node[] = [];
  for (let at: Node | null = before; at !== node; at = at.nextSibling) {
    if (at === null || !isGen(at)) return false;
    between.push(at);
  }
  // One a page behavior made and placed itself (a layer's backdrop, before its content) stays:
  // moved, it would be put back, and each move heard as a change.
  if (between.some((each) => !keyed.has(each))) return true;
  const after = node.nextSibling;
  for (const each of between) parent.insertBefore(each, after);
  return true;
}

/** Moves the cursor past `node`, or past the child of the container that holds it. */
export function advance(pl: Place, node: Node): void {
  let up: Node | null = node;
  while (up && up.parentNode !== pl.c) up = up.parentNode;
  if (up) pl.k = up;
}

/** Text: a node of its own where the element made the container, else the consumer's text. */
export function text(x: X, pl: Place, key: string, value: unknown): void {
  const data = String(value ?? "");
  const create = () => x.s.h.ownerDocument.createTextNode(data);
  if (!pl.m) {
    const children = Array.from(pl.c.childNodes);
    // A consumer's element that holds elements of its own keeps its text as written.
    if (children.some((child) => child.nodeType === 1 && !isGen(child))) return;
    const written = children.find((child) => child.nodeType === 3) as Text | undefined;
    if (written) {
      if (written.data !== data) written.data = data;
      if (madeText.has(written)) x.n.k.add(key);
      return;
    }
  }
  const node = make(x, pl, key, create) as Text;
  if (node.data !== data) node.data = data;
  advance(pl, node);
}

/** Whether the consumer wrote the family's part `marker` inside the part rendering now. */
export function wrote(x: X, marker: string): boolean {
  const kind = x.s.f.parts?.[marker];
  for (const n of x.s.I.values())
    if (n.d === kind && !isGen(n.e) && x.n.e.contains(n.e)) return true;
  return false;
}

/**
 * Text the plan writes as it is (a space between a tool call's name and its summary): the
 * element's to write where it made what holds it; a consumer writes its own.
 */
export function lit(x: X, pl: Place, key: string, value: string): void {
  if (!pl.m && !(pl.c.nodeType === 1 && isGen(pl.c as Element))) return;
  const node = make(x, pl, key, () => x.s.h.ownerDocument.createTextNode(value)) as Text;
  if (node.data !== value) node.data = value;
  advance(pl, node);
}

/** A slot: the consumer's content where it wrote some (what follows goes after it), else `fallback`. */
export function slot(x: X, pl: Place, name: string, fallback?: (pl: Place) => void): void {
  if (!pl.m && slotted(x, name)) {
    const children = Array.from(pl.c.childNodes).filter((child) => !isGen(child));
    const last = children[children.length - 1];
    if (last) pl.k = last;
  } else fallback?.(pl);
}

const hasContent = (node: Node) =>
  node.nodeType === 1 || (node.nodeType === 3 && (node as Text).data.trim() !== "");

/**
 * Whether the consumer gave content for the slot `name`: in the consumer's element the slot is
 * in, anything but the plan's own elements and what the element made; in the part's own element,
 * a child marked `slot="<name>"` for a named slot, and one marked with none for the default slot.
 */
export function slotted(x: X, name: string): boolean {
  const { s, n } = x;
  const d: Part = n.d;
  const path = d.sl?.[name];
  if (!path) return false;
  let box: Element | null = null;
  for (const m of path) {
    box = m[2] ? n.o : s.m(n, m);
    if (box) break;
  }
  box ??= n.e;
  const planned = new Set(d.pe?.map((m) => s.m(n, m)));
  const outer = box === n.e || box === n.o;
  const look = (parent: Node): boolean =>
    Array.from(parent.childNodes).some((child) => {
      if (isGen(child) || !hasContent(child)) return false;
      if (planned.has(child as Element)) return look(child);
      // A part of the element the consumer wrote is the plan's to place, not slot content.
      if (s.I.has(child as Element) && s.I.get(child as Element)?.d !== d) return false;
      if (!outer) return true;
      const marked = child.nodeType === 1 ? (child as Element).getAttribute("slot") : null;
      return name === "default" ? marked === null : marked === kebab(name);
    });
  return look(box);
}

/**
 * Whether the consumer gave the slot `name` as nothing on purpose (`cleared`, React's `null`): an
 * element of its own marked for the slot (`slot="<name>"`) with nothing in it.
 */
export const cleared = (x: X, name: string): boolean =>
  Array.from(x.n.e.children).some(
    (child) =>
      !isGen(child) &&
      child.getAttribute("slot") === kebab(name) &&
      !Array.from(child.childNodes).some(hasContent),
  );

/**
 * For a part that renders beside its own element (`fr`): the element of `m` the element made
 * right after it, holding what the plan gave the part (`part` in nest.ts).
 */
export const forwarded = new WeakSet<Element>();

function beside(x: X, m: Match): Element | null {
  if (!x.n.d.fr) return null;
  const next = x.n.e.nextElementSibling;
  // Only that one: what else stands there (another part's, its own) is not its to take.
  if (!next || !forwarded.has(next)) return null;
  return next.localName === m[0] && next.getAttribute("data-part") === m[1] ? next : null;
}

/**
 * The plan elements of a branch not rendered: the consumer's are hidden, not removed; a part's
 * own element is the part itself, unless the branch taken rendered it.
 */
export function hide(x: X, ms: readonly Match[]): void {
  for (const m of ms) {
    const found = m[2] ? (x.n.c.has(x.n.e) ? null : x.n.e) : (x.s.m(x.n, m, x.n.c) ?? beside(x, m));
    if (found) {
      x.n.c.add(found);
      w(x, found, { attributes: { hidden: true } }, []);
    }
  }
}

/** A part of another plan rendered inside (`use`): made by the element, with the props given. */
export function use(x: X, pl: Place, part: Part, given: Readonly<Record<string, unknown>>): void {
  const inside: Place = { ...pl, m: true };
  part.r?.(
    new X(x.s, x.n, x.i, x.v, (name) => (name in given ? given[name] : part.p?.[name]?.[1])),
    inside,
  );
  // What follows goes after what it rendered (a spinner, then its "Loading…").
  pl.k = inside.k;
}

/** An `each`'s list, as a list. */
export const list = (value: unknown): readonly unknown[] => (Array.isArray(value) ? value : []);
