/*
 * `@weiui/genui/dom`: what a view compiled for WeiUI Elements draws with. A view is a tree of plain
 * descriptions (`h`); `mount` puts it in the page and `update` changes only what differs from the
 * last one, so an element keeps its state, its focus and what it did to itself.
 */

import { motionStagger } from "@weiui/core/motion";
import {
  createPresenceMotion,
  createShift,
  type PresenceMotionOptions,
} from "@weiui/core/motion-dom";

/** How an element comes and goes, in Core's words. */
export type ViewMotion = Pick<
  PresenceMotionOptions,
  "preset" | "direction" | "speed" | "easing" | "appear"
> & { readonly stagger?: number };

export interface ViewNode {
  readonly tag: string;
  readonly props: Readonly<Record<string, unknown>>;
  readonly children: readonly Placed[];
}
/** A child, with what tells it from its siblings: its key, else its place, a condition's included. */
interface Placed {
  readonly id: string;
  readonly view: ViewNode | string;
}
export type ViewChild =
  ViewNode | string | number | null | undefined | false | readonly ViewChild[];

/**
 * One element. A prop is an attribute by its name (`true` is there with no value; `false` and
 * nothing are not there); `.name` sets a property, `@name` listens to an event. `key` tells it from
 * its siblings, `motion` says how it comes and goes, `shift` lets its children glide when reordered.
 */
export function h(
  tag: string,
  props?: Readonly<Record<string, unknown>> | null,
  ...children: readonly ViewChild[]
): ViewNode {
  const flat: Placed[] = [];
  const add = (child: ViewChild, place: string): void => {
    if (child === null || child === undefined || child === false) return;
    if (Array.isArray(child)) {
      for (const [index, each] of child.entries()) add(each, `${place}.${index}`);
      return;
    }
    if (typeof child !== "object") {
      flat.push({ id: `${place}:`, view: String(child) });
      return;
    }
    const view = child as ViewNode;
    const { key } = view.props;
    // A key counts within its own list.
    const own = key === undefined ? place : `${place.replace(/\.\d+$/, "")}=${String(key)}`;
    flat.push({ id: `${own}:${view.tag}`, view });
  };
  for (const [index, child] of children.entries()) add(child, String(index));
  return { tag, props: props ?? {}, children: flat };
}

interface Drawn {
  id: string;
  view: ViewNode | string;
  readonly node: Element | Text;
  children: Drawn[];
  readonly listeners: Map<string, (event: Event) => unknown>;
  motion?: ReturnType<typeof createPresenceMotion>;
  shift?: ReturnType<typeof createShift>;
}

const OWN = new Set(["key", "motion", "shift"]);
const sameValue = (a: unknown, b: unknown) =>
  Object.is(a, b) || (Array.isArray(a) && Array.isArray(b) && String(a) === String(b));

function assign(drawn: Drawn, before: ViewNode["props"], after: ViewNode["props"]) {
  const node = drawn.node as Element & Record<string, unknown>;
  for (const name of new Set([...Object.keys(before), ...Object.keys(after)])) {
    if (OWN.has(name)) continue;
    const value = after[name];
    if (name.startsWith("@")) {
      const type = name.slice(1);
      const listeners = drawn.listeners;
      if (!listeners.has(type))
        node.addEventListener(type, (event) => {
          // An event of the same name from an element inside is that one's, unless the page's own.
          if (event instanceof CustomEvent && event.target !== node) return;
          listeners.get(type)?.(event);
        });
      listeners.set(type, typeof value === "function" ? (value as () => unknown) : () => {});
    } else if (sameValue(before[name], value)) continue;
    else if (name.startsWith(".")) node[name.slice(1)] = value;
    else if (value === undefined || value === null || value === false) node.removeAttribute(name);
    else
      node.setAttribute(
        name,
        value === true ? "" : Array.isArray(value) ? value.join(" ") : String(value),
      );
  }
}

function draw({ id, view }: Placed, page: Document): Drawn {
  if (typeof view === "string")
    return { id, view, node: page.createTextNode(view), children: [], listeners: new Map() };
  const drawn: Drawn = {
    id,
    view,
    node: page.createElement(view.tag),
    children: [],
    listeners: new Map(),
  };
  assign(drawn, {}, view.props);
  drawn.children = view.children.map((child) => draw(child, page));
  (drawn.node as Element).append(...drawn.children.map((child) => child.node));
  return drawn;
}

const motionOf = (drawn: Drawn): ViewMotion | undefined =>
  typeof drawn.view === "string" ? undefined : (drawn.view.props.motion as ViewMotion | undefined);

/** Plays an element's way in: each that asks for it, once they are in the page. */
function enter(all: readonly Drawn[], first: boolean) {
  let coming = 0;
  for (const drawn of all) {
    const motion = motionOf(drawn);
    if (motion !== undefined && drawn.node instanceof HTMLElement) {
      const { stagger, appear, ...options } = motion;
      if (first && !appear) continue;
      const delay = stagger === undefined ? 0 : motionStagger(coming++, stagger);
      drawn.motion ??= createPresenceMotion(drawn.node, () => remove(drawn));
      drawn.motion.update(true, {
        ...options,
        appear: delay !== null,
        ...(delay ? { startDelay: delay } : {}),
      });
    }
  }
  for (const drawn of all) enter(drawn.children, first);
}

function forget(drawn: Drawn) {
  drawn.motion?.destroy();
  drawn.shift?.destroy();
  drawn.children.forEach(forget);
}
function remove(drawn: Drawn) {
  drawn.node.remove();
  forget(drawn);
}
function leave(drawn: Drawn) {
  const motion = motionOf(drawn);
  if (motion === undefined || !(drawn.node instanceof HTMLElement)) return remove(drawn);
  const { stagger: _, appear: __, ...options } = motion;
  drawn.motion ??= createPresenceMotion(drawn.node, () => remove(drawn));
  drawn.motion.update(true, options);
  drawn.motion.update(false, options);
}

/** `children` of `parent` changed to `views`: matched by key, else by place. */
function patchAll(
  parent: Element,
  children: readonly Drawn[],
  views: ViewNode["children"],
): Drawn[] {
  const known = new Map(children.map((child) => [child.id, child]));
  const fresh: Drawn[] = [];
  const next = views.map((placed) => {
    const { id, view } = placed;
    const found = known.get(id);
    if (found === undefined) {
      const drawn = draw(placed, parent.ownerDocument);
      fresh.push(drawn);
      return drawn;
    }
    known.delete(id);
    patch(found, view);
    return found;
  });
  for (const gone of known.values()) leave(gone);
  // Against each other, not the parent's own list: an element may hold more than what is given it.
  let after: ChildNode | undefined;
  for (const { node } of next) {
    if (after === undefined) {
      const first = children.find((child) => child.node.parentNode !== null)?.node;
      if (first === undefined) parent.append(node);
      else if (first !== node && !(first.compareDocumentPosition(node) & 2)) first.before(node);
    } else if (after.nextSibling !== node) after.after(node);
    after = node;
  }
  enter(fresh, false);
  return next;
}

function patch(drawn: Drawn, view: ViewNode | string) {
  const before = drawn.view;
  if (before === view) return;
  drawn.view = view;
  if (typeof view === "string" || typeof before === "string") {
    if (before !== view) (drawn.node as Text).data = String(view);
    return;
  }
  if (view.props.shift === true) drawn.shift ??= createShift(drawn.node as HTMLElement);
  drawn.shift?.before();
  assign(drawn, before.props, view.props);
  drawn.children = patchAll(drawn.node as Element, drawn.children, view.children);
  drawn.shift?.after();
}

/** An element drawn once, for a component that asks for a node (a VirtualList's `content`). */
export const toNode = (view: ViewNode, page: Document = document): Element =>
  draw({ id: "", view }, page).node as Element;

export interface MountedView {
  /** Draws again, with what the function gives now. */
  update(): void;
  destroy(): void;
}

/** Draws what `view` gives at the end of `target`, and again at each `update`. */
export function mount(target: Element, view: () => ViewChild): MountedView {
  let children = h("", null, view()).children.map((child) => draw(child, target.ownerDocument));
  target.append(...children.map((child) => child.node));
  enter(children, true);
  return {
    update() {
      children = patchAll(target, children, h("", null, view()).children);
    },
    destroy() {
      children.forEach(remove);
      children = [];
    },
  };
}
