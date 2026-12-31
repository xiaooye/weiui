/*
 * The order of a list, changed by hand: a finger, a mouse or the arrow keys on the handle of an item
 * (ListItem's `handle`). Where every item stands is read once, as a drag begins, and again only as
 * the list scrolls under it; on the way the items are only drawn elsewhere. The list's owner is told
 * where an item went, and puts its data in that order.
 */

import { takePointer } from "./controllers/shared";
import { partSelector } from "./dom";
import { announceOnPage } from "./live";
import { allowsMotion } from "./motion-preference";
import { scrollViewportOf } from "./parts";

/** An item that was moved: from which place to which, both from 0. */
export interface ReorderMove {
  from: number;
  to: number;
}
export interface ReorderOptions {
  /** Called once an item is let go in another place, or a key has moved it. */
  onReorder: (move: ReorderMove) => void;
  /** Called with the place a key moved an item to, from 1, and how many there are. */
  onMoved?: (position: number, count: number) => void;
}

const ITEM = partSelector("list-item", "root");
const HANDLE = partSelector("list-item", "handle");
/** How near an end of what scrolls a drag scrolls it, and how fast at most, in pixels. */
const EDGE = 56;
const SPEED = 14;
const SETTLE = { duration: 180, easing: "cubic-bezier(.2,.7,.3,1)" } as const;

interface Row {
  element: HTMLElement;
  index: number;
  /** Where its top is in what scrolls, and how tall it is. */
  top: number;
  height: number;
}

/** Has the handles in `list` move its items. Returns what stops it. */
export function watchReorder(list: HTMLElement, options: ReorderOptions): () => void {
  const page = list.ownerDocument;
  const view = page.defaultView;
  if (!view) return () => {};
  const scroller = () =>
    scrollViewportOf(list) ?? ((page.scrollingElement ?? page.documentElement) as HTMLElement);
  /** The items on the page, each what is drawn of a child of the list: a menu around it is not. */
  const items = () =>
    Array.from(list.children).flatMap((child, at) => {
      const element = child.matches(ITEM) ? child : child.querySelector(ITEM);
      const place = Number(child.getAttribute("aria-posinset"));
      return element
        ? [{ element: (place ? child : element) as HTMLElement, index: place ? place - 1 : at }]
        : [];
    });
  const count = () => {
    const [first] = Array.from(list.children);
    return Number(first?.getAttribute("aria-setsize")) || items().length;
  };
  const itemOf = (handle: Element) => items().find(({ element }) => element.contains(handle));

  let drag:
    | {
        pointer: number;
        handle: HTMLElement;
        held: Row;
        rows: Row[];
        area: HTMLElement;
        areaTop: number;
        areaBottom: number;
        startY: number;
        y: number;
        /** How far what it is in was scrolled as the drag began, and is now. */
        from: number;
        now: number;
        to: number;
        frame: number;
      }
    | undefined;

  const read = (area: HTMLElement): Row[] => {
    const { scrollTop } = area;
    return items().map(({ element, index }) => {
      const shift = Number.parseFloat(element.style.translate.split(" ")[1] ?? "") || 0;
      const { top, height } = element.getBoundingClientRect();
      return { element, index, top: top + scrollTop - shift, height };
    });
  };
  /** Draws every item where it is to go, were the held one let go now. */
  const draw = () => {
    if (!drag) return;
    const { held, rows } = drag;
    const by = drag.y - drag.startY + drag.now - drag.from;
    held.element.style.translate = `0 ${by}px`;
    const middle = held.top + held.height / 2 + by;
    let to = held.index;
    for (const row of rows) {
      if (row.index > held.index && middle > row.top + row.height / 2) to = Math.max(to, row.index);
      if (row.index < held.index && middle < row.top + row.height / 2) to = Math.min(to, row.index);
    }
    if (to === drag.to) return;
    drag.to = to;
    for (const { element, index } of rows) {
      if (index === held.index) continue;
      const over =
        index > held.index && index <= to ? -1 : index < held.index && index >= to ? 1 : 0;
      element.style.translate = over === 0 ? "" : `0 ${over * held.height}px`;
    }
  };
  /** Near an end of what scrolls it goes on that way, for as long as it is held there. */
  const roll = () => {
    if (!drag) return;
    const { area, y, areaTop, areaBottom } = drag;
    const over = Math.min(0, y - areaTop - EDGE) + Math.max(0, y - areaBottom + EDGE);
    drag.frame = 0;
    if (over === 0) return;
    area.scrollTop += (Math.max(-EDGE, Math.min(EDGE, over)) / EDGE) * SPEED;
    const now = area.scrollTop;
    if (now === drag.now) return;
    drag.now = now;
    // A long list has other rows on the page now.
    const known = new Set(drag.rows.map(({ index }) => index));
    const rows = read(area);
    if (rows.some(({ index }) => !known.has(index)))
      drag.rows = [
        ...drag.rows.filter(({ index }) => !rows.some((row) => row.index === index)),
        ...rows,
      ];
    draw();
    drag.frame = view.requestAnimationFrame(roll);
  };
  const stop = () => {
    const ended = drag;
    if (!ended) return;
    drag = undefined;
    if (ended.frame) view.cancelAnimationFrame(ended.frame);
    list.removeAttribute("data-reordering");
    ended.held.element.removeAttribute("data-dragged");
    for (const { element } of ended.rows) element.style.translate = "";
    ended.held.element.style.translate = "";
    if (ended.handle.hasPointerCapture?.(ended.pointer))
      ended.handle.releasePointerCapture(ended.pointer);
  };

  const pointerdown = (event: PointerEvent) => {
    const handle = (event.target as Element | null)?.closest<HTMLElement>(HANDLE);
    const item = handle && itemOf(handle);
    if (!handle || !item || drag || event.button !== 0) return;
    const area = scroller();
    const rows = read(area);
    const held = rows.find(({ index }) => index === item.index);
    if (!held) return;
    const box = area.getBoundingClientRect();
    const whole = area === page.scrollingElement;
    // Its finger is no pull on the sheet the list is in.
    takePointer(event as never);
    handle.setPointerCapture?.(event.pointerId);
    drag = {
      pointer: event.pointerId,
      handle,
      held,
      rows,
      area,
      areaTop: whole ? 0 : box.top,
      areaBottom: whole ? view.innerHeight : box.bottom,
      startY: event.clientY,
      y: event.clientY,
      from: area.scrollTop,
      now: area.scrollTop,
      to: held.index,
      frame: 0,
    };
    list.setAttribute("data-reordering", "");
    held.element.setAttribute("data-dragged", "");
  };
  const pointermove = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    takePointer(event as never);
    drag.y = event.clientY;
    draw();
    drag.frame ||= view.requestAnimationFrame(roll);
  };
  const pointerup = (event: PointerEvent) => {
    if (!drag || event.pointerId !== drag.pointer) return;
    const { held, to } = drag;
    const was = held.element.getBoundingClientRect().top;
    stop();
    if (to !== held.index) options.onReorder({ from: held.index, to });
    // Once its owner has put it there, it goes the rest of the way from where it was let go.
    view.requestAnimationFrame(() => {
      const by = was - held.element.getBoundingClientRect().top;
      if (Math.abs(by) < 1 || !held.element.isConnected || !allowsMotion(list)) return;
      held.element.animate?.([{ translate: `0 ${by}px` }, { translate: "0 0" }], SETTLE);
    });
  };
  const pointercancel = (event: PointerEvent) => {
    if (event.pointerId === drag?.pointer) stop();
  };
  const keydown = (event: KeyboardEvent) => {
    if (event.key === "Escape" && drag) {
      event.preventDefault();
      event.stopPropagation();
      stop();
      return;
    }
    const handle = (event.target as Element | null)?.closest<HTMLElement>(HANDLE);
    if (!handle || event.altKey || event.ctrlKey || event.metaKey) return;
    const last = count() - 1;
    const from = itemOf(handle)?.index;
    if (from === undefined) return;
    const to = { ArrowUp: from - 1, ArrowDown: from + 1, Home: 0, End: last }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    if (to === from || to < 0 || to > last) return;
    options.onReorder({ from, to });
    options.onMoved?.(to + 1, last + 1);
    // An item put elsewhere on the page loses the focus: its handle has it again.
    view.requestAnimationFrame(() => {
      if (page.activeElement === handle) return;
      const there = items().find(({ index }) => index === to)?.element;
      const next = there?.querySelector<HTMLElement>(HANDLE);
      (handle.isConnected ? handle : next)?.focus();
    });
  };
  // A handle is held, not pressed for a menu, and nothing in it is dragged by the browser.
  const quiet = (event: Event) => {
    if ((event.target as Element | null)?.closest(HANDLE)) event.preventDefault();
  };
  const heard = [
    ["pointerdown", pointerdown],
    ["pointermove", pointermove],
    ["pointerup", pointerup],
    ["pointercancel", pointercancel],
    ["lostpointercapture", pointercancel],
    ["keydown", keydown],
    ["contextmenu", quiet],
    ["dragstart", quiet],
  ] as const;
  for (const [type, hear] of heard) list.addEventListener(type, hear as EventListener);
  return () => {
    stop();
    for (const [type, hear] of heard) list.removeEventListener(type, hear as EventListener);
  };
}

const moves = new WeakMap<object, ReorderMove>();
/** The last move in `list`: what its owner is told. */
export const lastMove = (list: unknown): ReorderMove =>
  moves.get(list as object) ?? { from: 0, to: 0 };

/**
 * `watchReorder` for a runtime to call with a list on the page: `moved` is called with each move in
 * `lastMove`, and what `said` gives for a key's is announced. Returns what stops it.
 */
export function holdOrder(
  list: unknown,
  moved: () => void,
  said: (position: number, count: number) => string,
): () => void {
  const element = list as HTMLElement | null | undefined;
  if (typeof element?.addEventListener !== "function") return () => {};
  return watchReorder(element, {
    onReorder: (move) => {
      moves.set(element, move);
      moved();
    },
    onMoved: (position, count) => announceOnPage(element.ownerDocument, said(position, count)),
  });
}
