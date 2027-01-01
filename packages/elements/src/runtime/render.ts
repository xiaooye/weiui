/*
 * Rendering a plan's nodes over the consumer's: each helper is one kind of node, imported by a
 * family module only where its plan has that kind. A plan element matches a consumer's node, is
 * transparent (the consumer's content stands in for it), or is made by the element when nothing
 * of the consumer's goes in it; a slot is the consumer's content where it wrote some; a branch not
 * taken hides the consumer's nodes and drops the made ones.
 */
import { describeDiagnostic, warnOnce } from "@weiui/core";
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
import { consumerAttribute, GENERATED } from "./patch.js";

declare const process: { env: { NODE_ENV?: string } };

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
  /**
   * The consumer writes it, and nothing marks it (a breadcrumb's `<ol>`, a checkbox's row around
   * its input and label): the consumer's child of its tag where it renders (`written`).
   */
  readonly w?: 1;
  /** The element's in any case, not looked for: what holds an entry's content (`filled.ts`). */
  readonly g?: 1;
}

/**
 * For a plan element the consumer writes that nothing marks (`w`): the consumer's first element of
 * its tag right in the node it renders in, marked as no part and for no slot, that no other plan
 * element took. It is that element, so it takes what the plan writes on it (`wui-breadcrumb__list`,
 * `wui-checkbox__row`), as the other runtimes render it around the same content.
 */
function written(x: X, pl: Place, e: El): Element | null {
  if (!e.w || pl.c.nodeType !== 1) return null;
  for (const child of Array.from((pl.c as Element).children))
    if (
      child.localName === e.m[0] &&
      !isGen(child) &&
      !x.s.I.has(child) &&
      !x.n.c.has(child) &&
      consumerAttribute(child, "data-part") === null &&
      child.getAttribute("slot") === null
    )
      return child;
  return null;
}

/**
 * For a plan element that only holds a named slot (a switch's track label around its `onLabel`):
 * the consumer's one element marked for that slot, of its tag, in the part's own element or in the
 * plan element they wrote around it (a navigation item's link around its icon). It is that element,
 * so it takes what the plan writes on it (`wui-switch__track-label`), as the element the other
 * runtimes render around the same content does.
 */
function holder(x: X, pl: Place, e: El): Element | null {
  if (e.t !== undefined || e.q?.length || e.sl?.length !== 1) return null;
  const name = e.sl[0] as string;
  if (name === "default") return null;
  let content = slotContent(x, name, true);
  if (content.length === 0)
    content = Array.from(pl.c.childNodes).filter((child) => !isGen(child) && inSlot(child, name));
  const only = content.length === 1 ? content[0] : undefined;
  return only?.nodeType === 1 &&
    (only as Element).localName === e.m[0] &&
    !x.n.c.has(only as Element)
    ? (only as Element)
    : null;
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
  let made = pl.m || e.g === 1;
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
    else if (!e.ho)
      node = s.m(n, e.m, n.c) ?? beside(x, e.m) ?? holder(x, pl, e) ?? written(x, pl, e);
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
  try {
    if (process.env.NODE_ENV !== "production" && !node && !pl.m) {
      const [tag, part, own] = e.m;
      const missingList =
        e.w &&
        (tag === "ol" || tag === "ul") &&
        Array.from(pl.c.childNodes).some((child) => !isGen(child) && hasContent(child));
      const missingOwn = own && n === s.r && !CONTAINERS.test(tag) && e.t !== 0;
      const missingForward = n.d.fw?.[0] === tag && n.d.fw?.[1] === part;
      if (missingList || (!made && (missingOwn || missingForward))) {
        const markup = `<${tag}${part ? ` data-part="${part}"` : ""}>`;
        // Plan keys are numeric paths. A diagnostic marker cannot retain a made node.
        const marker = `missing:${key}`;
        n.k.add(marker);
        // The parser or a consumer may supply the node before this turn ends. The State clears
        // these entries each time it renders, including when the branch is no longer taken.
        queueMicrotask(() =>
          queueMicrotask(() => {
            if (s.I.get(n.e) !== n || !n.e.isConnected || !n.k.delete(marker)) return;
            warnOnce(
              "WUI112",
              describeDiagnostic(
                `<${s.h.localName}> is missing its ${markup} wrapper`,
                `write ${markup} around its content inside <${s.h.localName}>`,
              ),
            );
          }),
        );
      }
    }
  } catch (error) {
    // Unbundled Elements has no process, just as in the other development checks.
    if (!(error instanceof ReferenceError)) throw error;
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
  let node: Text | undefined;
  if (!pl.m) {
    const children = Array.from(pl.c.childNodes);
    // A consumer's element that holds elements of its own keeps its text as written.
    if (children.some((child) => child.nodeType === 1 && !isGen(child))) return;
    node = children.find((child): child is Text => child.nodeType === 3);
    if (node && madeText.has(node)) x.n.k.add(key);
  }
  node ??= make(x, pl, key, () => x.s.h.ownerDocument.createTextNode(data)) as Text;
  if (node.data !== data) node.data = data;
  // Keep following parts after this label even when we reuse its text node.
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
 * element's to write where it made what holds it; a consumer writes its own. A slot's fallback
 * (`fallback`: a breadcrumb separator's "/") stands where the consumer wrote nothing, in the
 * consumer's element as in the element's own, as it does on the other runtimes.
 */
export function lit(x: X, pl: Place, key: string, value: string, fallback?: 1): void {
  if (!fallback && !pl.m && !(pl.c.nodeType === 1 && isGen(pl.c as Element))) return;
  const node = make(x, pl, key, () => x.s.h.ownerDocument.createTextNode(value)) as Text;
  if (node.data !== value) node.data = value;
  advance(pl, node);
}

/**
 * A slot: the consumer's content where it wrote some (what follows goes after it), else
 * `fallback`. With `parts`, the default slot of a part that places none of its family's parts
 * itself: the parts the consumer wrote there count as its content for where what follows goes.
 */
export function slot(
  x: X,
  pl: Place,
  name: string,
  fallback?: (pl: Place) => void,
  parts?: 1,
): void {
  if (!pl.m) putBack(pl.c);
  if (!pl.m && slotted(x, name)) {
    const children = Array.from(pl.c.childNodes).filter((child) => !isGen(child));
    // In the part's own element the slot's content is what is marked for it: another slot's after
    // it is not where what follows goes. Put after the last of them all, an input between a
    // prefix and a suffix went after the suffix, and the suffix's cursor moved it back, endlessly.
    const outer = marking(x, pl.c);
    const mine = outer ? children.filter((child) => inSlot(child, name)) : children;
    const last = mine[mine.length - 1] ?? children[children.length - 1];
    if (last) pl.k = last;
  } else {
    if (!pl.m && parts) afterParts(x, pl);
    fallback?.(pl);
  }
}

/**
 * Where the default slot holds only parts the consumer wrote in the part's own element (a field's
 * label, control and description), not slot content (`slotted`): what follows still goes after
 * them, where the other runtimes render it after the children, not before the first of them.
 */
function afterParts(x: X, pl: Place): void {
  if (pl.c !== x.n.e && pl.c !== x.n.o) return;
  let last: Node | null = null;
  for (const child of Array.from(pl.c.childNodes)) {
    if (child.nodeType !== 1 || isGen(child) || (child as Element).getAttribute("slot") !== null)
      continue;
    const part = x.s.I.get(child as Element);
    if (part && part.d !== x.n.d) last = child;
  }
  // Only forward: a cursor already past them stays where it is.
  if (last && (pl.k === null || pl.k.compareDocumentPosition(last) & 4)) pl.k = last;
}

/** Whether a child of a part's own element is content of the slot `name` (as `slotted` reads it). */
function inSlot(child: Node, name: string): boolean {
  if (!hasContent(child)) return false;
  const marked = child.nodeType === 1 ? (child as Element).getAttribute("slot") : null;
  return name === "default" ? marked === null : marked === kebab(name);
}

const hasContent = (node: Node) =>
  node.nodeType === 1 || (node.nodeType === 3 && (node as Text).data.trim() !== "");

/**
 * Whether `box` is an element of the consumer's where several slots meet, each child marked for
 * its own (`slot="<name>"`, none for the default): the part's element, its own element, or the
 * element it forwards to (a chip's button, holding its icon and its label).
 */
const marking = (x: X, box: Node | null): boolean =>
  box === x.n.e || box === x.n.o || (box !== null && box === x.n.f);

/**
 * The consumer's content for the slot `name`, the nodes as they stand in the consumer's element
 * the slot is in: anything but the plan's own elements (their content looked into) and what the
 * element made; in the part's own element, a child marked `slot="<name>"` for a named slot, and
 * one marked with none for the default slot.
 */
function slotContent(x: X, name: string, own = false): Node[] {
  const { s, n } = x;
  const d: Part = n.d;
  const path = d.sl?.[name];
  if (!path) return [];
  let box: Element | null = null;
  for (const m of path) {
    // The part's own element, as `own` finds it: the root's container is the element itself —
    // not the root's own element before it renders (`o`), which may be another of its branches'
    // (an input's group holds its prefix; the consumer's `<input>`, its own without one, holds
    // nothing, and a prefix looked for in it was never found).
    box = m[2] ? (n === s.r && CONTAINERS.test(m[0]) ? s.h : n.o) : s.m(n, m);
    if (box) break;
  }
  box ??= n.e;
  const planned = new Set(d.pe?.map((m) => s.m(n, m)));
  const outer = marking(x, box);
  const out: Node[] = [];
  if (own && !outer) return out;
  const look = (parent: Node): void => {
    for (const child of Array.from(parent.childNodes)) {
      if (isGen(child) || !hasContent(child)) continue;
      if (planned.has(child as Element)) {
        if (!own) look(child);
      }
      // A part of the element the consumer wrote is the plan's to place, not slot content: but for
      // one in a named slot's own element, or marked for that slot (a navigation's pinned items).
      else if (
        name === "default" &&
        s.I.has(child as Element) &&
        s.I.get(child as Element)?.d !== d
      )
        continue;
      else if (!outer || inSlot(child, name)) out.push(child);
    }
  };
  look(box);
  return out;
}

/** Whether the consumer gave content for the slot `name` (`slotContent`). */
export const slotted = (x: X, name: string): boolean => slotContent(x, name).length > 0;

/** The text of the consumer's that `unslot` keeps aside, by node, until its slot renders again. */
const aside = new WeakMap<Text, string>();

/**
 * The slots only a branch not taken renders (a key's own text where its shortcut shows instead):
 * the consumer's elements in them hidden, its text kept aside, as the other runtimes drop it.
 * Only where the slot is in the part's own element, and only what stands right in it: a plan
 * element that holds a slot is hidden itself on a branch not taken (a closed submenu's content),
 * and what is inside the plan's elements (a trigger's label) is theirs to render.
 */
export function unslot(x: X, names: readonly string[]): void {
  for (const name of names)
    for (const node of slotContent(x, name, true)) {
      // Another element (a skeleton in a skeleton) is its own to write on: left as it is.
      if (node.nodeType === 1 && (node as Element).localName.includes("-")) continue;
      if (node.nodeType === 1) {
        x.n.c.add(node as Element);
        w(x, node as Element, { attributes: { hidden: true } }, []);
      } else {
        aside.set(node as Text, (node as Text).data);
        (node as Text).data = "";
      }
    }
}

/** The text `unslot` kept aside in `container`, put back as its slot renders. */
function putBack(container: Node): void {
  for (const child of Array.from(container.childNodes)) {
    const kept = child.nodeType === 3 ? aside.get(child as Text) : undefined;
    if (kept === undefined) continue;
    aside.delete(child as Text);
    if ((child as Text).data === "") (child as Text).data = kept;
  }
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
