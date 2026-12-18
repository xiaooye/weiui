/*
 * A `use` of a part with a controller: one of the family's own public parts, made as the consumer
 * would write it (`part`), or another element family's root, made as its element (`nest`).
 */
import { given as givenTo, isGen, kebab, type Place, stateOf, type X } from "./element.js";
import { advance, forwarded, make } from "./render.js";

/** Sets `name` on a node the element made, unless it already says so. */
function set(node: Element, name: string, value: unknown): void {
  const text =
    value === undefined || value === null || value === false
      ? null
      : value === true
        ? ""
        : String(value);
  if (node.getAttribute(name) !== text)
    if (text === null) node.removeAttribute(name);
    else node.setAttribute(name, text);
}

/**
 * The family's own public part `marker`: the consumer's, where it wrote one here, else one made,
 * marked with its `data-part` and given its props as `data-*`; it renders as that part. `kids`
 * renders what the plan puts in it.
 */
export function part(
  x: X,
  pl: Place,
  key: string,
  tag: string,
  marker: string,
  given: Readonly<Record<string, unknown>>,
  kids?: (pl: Place) => void,
): void {
  const { s } = x;
  const kind = s.f.parts?.[marker];
  if (!pl.m)
    for (const n of s.I.values())
      if (n.d === kind && !isGen(n.e) && pl.c.contains(n.e)) {
        advance(pl, n.e);
        return;
      }
  let fresh = false;
  const node = make(x, pl, key, () => {
    fresh = true;
    return s.h.ownerDocument.createElement(tag);
  }) as Element;
  set(node, "data-part", marker);
  // A scalar is its `data-*`, as a consumer writes it; an object or a function its value.
  const values: Record<string, unknown> = {};
  for (const [name, value] of Object.entries(given))
    if (value !== null && (typeof value === "object" || typeof value === "function"))
      values[name] = value;
    else set(node, `data-${kebab(name)}`, value);
  if (Object.keys(values).length > 0) givenTo.set(node, values);
  else givenTo.delete(node);
  advance(pl, node);
  const forward = kind?.fw;
  if (kids && forward && kind?.fr) {
    // What the plan puts in a part that renders its content beside itself (response details'
    // `pre`, after its button) goes in that element, made here: the part takes it as its own.
    const box = make(x, pl, `${key}>`, () =>
      s.h.ownerDocument.createElement(forward[0]),
    ) as Element;
    set(box, "data-part", forward[1]);
    forwarded.add(box);
    kids({ c: box, k: null, m: true });
    advance(pl, box);
  } else kids?.({ c: node, k: null, m: true });
  // Made now: it is found as its part in the render that follows at once.
  if (fresh) s.u();
}

const heard = new WeakMap<Element, Record<string, (detail: unknown) => void>>();

/**
 * Another family's element (`tag`), made here: each prop set as its property, each handler of
 * `on` (an event of it) called with the event's detail.
 */
export function nest(
  x: X,
  pl: Place,
  key: string,
  tag: string,
  props: Readonly<Record<string, unknown>>,
  on: Readonly<Record<string, (detail: unknown) => void>> = {},
): void {
  // Its props are set before it is on the page: it starts as given.
  // By the plan's names, through its state: a prop named as a host attribute (a toast's `title`)
  // has another property.
  const give = (live: Element) => {
    const state = stateOf(live);
    for (const [name, value] of Object.entries(props))
      if (state === undefined) {
        const record = live as unknown as Record<string, unknown>;
        if (record[name] !== value) record[name] = value;
      } else if (state.get(name) !== value) state.set(name, value);
  };
  const node = make(x, pl, key, () => {
    const made = x.s.h.ownerDocument.createElement(tag);
    give(made);
    return made;
  }) as Element;
  give(node);
  let listeners = heard.get(node);
  if (!listeners) {
    listeners = {};
    heard.set(node, listeners);
    const current = listeners;
    for (const type of Object.keys(on))
      node.addEventListener(type, (event) => current[type]?.((event as CustomEvent).detail));
  }
  Object.assign(listeners, on);
  advance(pl, node);
}
