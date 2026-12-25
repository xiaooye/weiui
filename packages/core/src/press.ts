/*
 * What one press means, told apart: held still it is a long press; moved, it belongs to whatever
 * follows it (a scroll, a swipe, a sheet pulled down); and the click a browser makes of it
 * afterwards is not one more answer to it. Each is called from a runtime's event or effect, with
 * the element on the page: nothing here touches the page at import, and each listener is taken off
 * again.
 */
import {
  type Point,
  pageTimers,
  pointerTaken,
  pointerTakenIn,
  pointOf,
  type Scheduler,
  takePointer,
} from "./controllers/shared";
import type { WeiUIEvent } from "./dom";
import { listen } from "./listen";

/** How long a finger rests on something before that is a long press, in milliseconds. */
const LONG_PRESS = 520;
/** How far it may wander meanwhile, in pixels: past that it scrolls, or drags something. */
const LONG_PRESS_SLOP = 10;

/** Whether `target` is in an overlay opened inside `element`: what happens there is the overlay's. */
function inOverlayOf(
  element: Partial<Element> | null | undefined,
  target: Partial<Element> | null | undefined,
): boolean {
  const layer = target?.closest?.("[data-wui-layer]");
  return layer != null && layer !== element && element?.contains?.(layer) === true;
}

/**
 * What `event` is about inside the element it is heard on, if it is that element's to answer: not
 * when it was refused already, nor when it comes from an overlay opened in there, wherever a
 * runtime renders it, or from one of `fields`, whose own it is.
 */
export function targetIn(event: WeiUIEvent, fields?: string): Element | undefined {
  const heard = event.currentTarget as Partial<Element> | null | undefined;
  const target = event.target as Partial<Element> | null | undefined;
  if (event.defaultPrevented || typeof target?.closest !== "function") return undefined;
  if (heard?.contains?.(target as Element) !== true) return undefined;
  if (fields !== undefined && target.closest(fields)) return undefined;
  return inOverlayOf(heard, target) ? undefined : (target as Element);
}

/** The presses watched already: of several elements around one another, the innermost answers. */
const watched = new WeakSet<object>();

const pointerOf = (event: unknown) => (event as Partial<PointerEvent>).pointerId;

/**
 * Follows the press `down` began and calls `onLongPress`, with where it is, once it has rested
 * there for long enough. The pointer is then taken: nothing else is dragged by it, and its release
 * clicks nothing. A press that moves away, scrolls the page, is let go, is joined by a second
 * finger or starts a drag is none. Returns what stops watching.
 */
export function watchLongPress(
  down: WeiUIEvent,
  onLongPress: (point: Point) => void,
  scheduler: Scheduler = pageTimers,
): () => void {
  const pressed = down.currentTarget as Partial<Element> | null | undefined;
  const document = pressed?.ownerDocument;
  const start = pointOf(down);
  const press = (down as WeiUIEvent & { nativeEvent?: object }).nativeEvent ?? down;
  if (!document || start === undefined || pointerTaken(down) || watched.has(press)) return () => {};
  watched.add(press);
  const pointer = pointerOf(down);
  const same = (event: Event) => pointerOf(event) === pointer;
  const stops: (() => void)[] = [];
  const stop = () => {
    for (const each of stops.splice(0)) each();
  };
  const ended = (event: Event) => {
    if (same(event)) stop();
  };
  stops.push(
    listen(
      document,
      "pointermove",
      (event) => {
        const at = pointOf(event);
        if (same(event) && at && Math.hypot(at.x - start.x, at.y - start.y) > LONG_PRESS_SLOP)
          stop();
      },
      true,
    ),
    // Heard after the parts it passed: one that began a drag has taken it.
    listen(document, "pointermove", (event) => {
      if (same(event) && pointerTaken(event)) stop();
    }),
    listen(document, "pointerup", ended, true),
    listen(document, "pointercancel", ended, true),
    listen(document, "pointerdown", stop, true),
    listen(
      document,
      "scroll",
      (event) => {
        if ((event.target as Partial<Node> | null)?.contains?.(pressed as Node)) stop();
      },
      { capture: true, passive: true },
    ),
    scheduler(() => {
      stop();
      stops.push(
        listen(document, "pointermove", (event) => same(event) && takePointer(event), true),
        listen(document, "pointerup", ended, true),
        listen(document, "pointercancel", ended, true),
      );
      swallowClick(document);
      onLongPress(start);
    }, LONG_PRESS),
  );
  return stop;
}

/**
 * Keeps from the page what the browser still makes of the press under way, which has had its
 * answer: the click it ends in, and for a finger the `mousedown` before that, which would be one
 * more press, on what opened under the finger. A click from a key or a script goes through; the
 * wait ends with that click, or the next press or key.
 */
export function swallowClick(document: Document): void {
  const stop = () => {
    for (const remove of listeners) remove();
  };
  const refuse = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
  };
  const listeners = [
    // A mouse's own comes with its `pointerdown`, before there was an answer.
    listen(document, "mousedown", refuse, true),
    listen(
      document,
      "click",
      (event) => {
        if ((event as MouseEvent).detail === 0) return;
        stop();
        refuse(event);
      },
      true,
    ),
    listen(document, "pointerdown", stop, true),
    listen(document, "keydown", stop, true),
  ];
}

/** How far a finger goes, in pixels, before its way is known: a tap trembles, and still clicks. */
const PULL_DISTANCE = 8;
/** The strips along the sides of the page, in pixels, that belong to the system's back gesture. */
const PAGE_EDGE = 32;
/** What is let go this fast, in pixels a millisecond, and this far on, was flicked. */
const FLICK_SPEED = 0.3;
const FLICK_DISTANCE = 10;
/** How far back the speed of a release is measured, in milliseconds: a finger that rested is slow. */
const RECENT = 100;

/** Where a finger let go of what it pulled: how far on, and how fast, in pixels a millisecond. */
export interface PullRelease {
  /** Down the page; below 0, up. */
  distance: number;
  speed: number;
}
export interface PullHandlers {
  /**
   * Asked once, when the finger has set out up or down the page: whether the element goes with it,
   * for as long as the finger stays down. If not, what it was put `on` scrolls.
   */
  takes: (down: boolean, on: Element | null) => boolean;
  /** How far it has gone since, in pixels: down the page; below 0, up. */
  pulled: (distance: number) => void;
  /** Let go; without a `release` the pull is called off, and nothing comes of it. */
  ended: (release?: PullRelease) => void;
}

/**
 * Follows a finger that pulls `element` up or down the page. A pull across it, one that begins at
 * the side of the page or in an overlay opened inside it, a second finger, and a press or a pull
 * that something inside has taken are left alone. Heard as touch events: those can still refuse a
 * scroll as it begins. Returns what stops it.
 */
export function watchPull(element: HTMLElement, handlers: PullHandlers): () => void {
  const document = element.ownerDocument;
  /** The press the finger began with. */
  let pressed: Event | undefined;
  let pull:
    | {
        id: number;
        x: number;
        y: number;
        on: Element | null;
        ours?: boolean;
        /** Where it was, and when: the latest first, as far back as its speed is measured. */
        trail: { y: number; time: number }[];
        stops: (() => void)[];
      }
    | undefined;
  const drop = (release?: PullRelease) => {
    const dropped = pull;
    pull = undefined;
    for (const stop of dropped?.stops ?? []) stop();
    if (dropped?.ours) handlers.ended(release);
  };
  const finger = (event: Event) =>
    Array.from((event as TouchEvent).changedTouches).find((touch) => touch.identifier === pull?.id);
  const start = (event: Event) => {
    drop();
    const [touch, second] = Array.from((event as TouchEvent).touches);
    if (touch === undefined || second !== undefined) return;
    const { identifier: id, clientX: x, clientY: y } = touch;
    const width = document.documentElement.clientWidth || Number.POSITIVE_INFINITY;
    if (x < PAGE_EDGE || x > width - PAGE_EDGE) return;
    // What has no box of its own (a sheet, on a wider page) is not pulled either.
    if (inOverlayOf(element, event.target as Element) || element.getClientRects().length === 0)
      return;
    pull = {
      id,
      x,
      y,
      on: event.target as Element | null,
      trail: [{ y, time: event.timeStamp }],
      stops: [
        // Heard after the parts it passed: one that began a drag has taken it.
        listen(document, "pointermove", (moved) => {
          if (pull?.ours === undefined && pull !== undefined && pointerTaken(moved))
            pull.ours = false;
        }),
        // And before them once it is ours, so that no other drag begins.
        listen(document, "pointermove", (moved) => void (pull?.ours && takePointer(moved)), true),
      ],
    };
  };
  const move = (event: Event) => {
    const touch = finger(event);
    if (pull === undefined || touch === undefined || pull.ours === false) return;
    const { clientX: x, clientY: y } = touch;
    if (pull.ours === undefined) {
      const down = y - pull.y;
      if (Math.hypot(x - pull.x, down) < PULL_DISTANCE) return;
      // The way it sets out says whose it is, for as long as the finger stays down.
      pull.ours =
        Math.abs(down) > Math.abs(x - pull.x) &&
        !pointerTaken(event) &&
        !(pressed && pointerTakenIn(pressed, element)) &&
        handlers.takes(down > 0, pull.on);
      pull.y = y;
      if (!pull.ours) return;
      // Of several that could go with it, the innermost does: it hears of it first.
      takePointer(event);
    }
    if (event.cancelable) event.preventDefault();
    const time = event.timeStamp;
    pull.trail = [{ y, time }, ...pull.trail.filter((point) => time - point.time < RECENT)];
    handlers.pulled(y - pull.y);
  };
  const end = (event: Event) => {
    if (pull === undefined || finger(event) === undefined) return;
    if (event.type !== "touchend" || !pull.ours) return drop();
    const [last, ...earlier] = pull.trail;
    const first = earlier.filter((point) => event.timeStamp - point.time < RECENT).pop();
    drop({
      distance: (last?.y ?? pull.y) - pull.y,
      speed: last && first ? (last.y - first.y) / Math.max(1, last.time - first.time) : 0,
    });
  };
  const stops = [
    listen(
      element,
      "pointerdown",
      (event) => {
        pressed = event;
      },
      true,
    ),
    listen(element, "touchstart", start, { passive: true }),
    listen(element, "touchmove", move, { passive: false }),
    listen(element, "touchend", end),
    listen(element, "touchcancel", end),
  ];
  return () => {
    for (const stop of stops) stop();
    drop();
  };
}

/** Whether what was let go there goes on down and away: far enough, or flicked. */
export function pulledAway({ distance, speed }: PullRelease, enough: number): boolean {
  return distance >= enough || (speed >= FLICK_SPEED && distance >= FLICK_DISTANCE);
}

/** Whether something from `from` up to `within` still scrolls the way a finger moves over it. */
export function scrollsOn(from: Element | null, within: Element, down: boolean): boolean {
  // What is longer than its box and shows all the same does not scroll.
  const scrolls = (at: Element) =>
    /auto|scroll/.test(at.ownerDocument.defaultView?.getComputedStyle(at).overflowY ?? "");
  for (let at = from; at !== null; at = at === within ? null : at.parentElement) {
    if (
      down ? at.scrollTop > 0 : at.scrollTop + at.clientHeight < at.scrollHeight - 1 && scrolls(at)
    )
      return true;
  }
  return false;
}

/** How far down `sheet` is let go for it to leave: a third of its height, or a fifth of the page's. */
export function sheetLeavesAt(sheet: HTMLElement): number {
  const page = sheet.ownerDocument.documentElement.clientHeight || Number.POSITIVE_INFINITY;
  return Math.min(sheet.offsetHeight / 3, page / 5);
}

/** What a panel that rests on the bottom edge of the page says of how a finger pulls it. */
export interface SheetPull extends Pick<PullHandlers, "takes"> {
  /** What it is pulled by. @default the panel */
  by?: HTMLElement;
  /**
   * How far down it stands as a pull begins, and at its highest, in pixels: no pull takes it above
   * that. @default 0 and 0
   */
  stands?: () => readonly [now: number, highest: number];
  /** Let go, that far down. */
  released: (release: PullRelease, at: number) => void;
}

/**
 * Has `sheet` go with a finger that pulls it: how far down it is meanwhile is its
 * `--wui-sheet-drag`, and `data-dragging` marks it. Returns what stops it.
 */
export function pullSheet(
  sheet: HTMLElement,
  { by = sheet, takes, stands, released }: SheetPull,
): () => void {
  let held = false;
  let [from, highest] = [0, 0];
  const at = (distance: number) => Math.max(highest, from + distance);
  const rest = () => {
    sheet.removeAttribute("data-dragging");
    sheet.style.removeProperty("--wui-sheet-drag");
  };
  /** Back to where it stands; one that closes goes from where it was let go, and is put back gone. */
  const settle = () => {
    const leaving = sheet.closest('[data-state="closed"]')?.getAnimations?.() ?? [];
    if (leaving.length === 0) return rest();
    void Promise.allSettled(leaving.map((animation) => animation.finished)).then(() => {
      if (!held) rest();
    });
  };
  const stop = watchPull(by, {
    takes: (down, on) => {
      held = takes(down, on);
      if (held) [from, highest] = stands?.() ?? [0, 0];
      return held;
    },
    pulled: (distance) => {
      sheet.setAttribute("data-dragging", "");
      sheet.style.setProperty("--wui-sheet-drag", `${at(distance)}px`);
    },
    ended: (release) => {
      held = false;
      sheet.removeAttribute("data-dragging");
      if (release) released(release, at(release.distance));
      // It goes on from where it was let go: there for a frame yet, then to where it now stands.
      sheet.ownerDocument.defaultView?.requestAnimationFrame(() => {
        if (!held) settle();
      });
    },
  });
  return () => {
    stop();
    settle();
  };
}

/**
 * Lets a finger pull `sheet` down and away: `onDismiss` is called when it is let go far enough
 * down, or flicked. What it holds scrolls as ever: only from its top does a pull down move the
 * sheet, and no pull scrolls the page behind it. `by` is what it is pulled by, for a part of it
 * alone, which says itself what it `takes`. Returns what stops it.
 */
export function watchSheetDrag(
  sheet: unknown,
  onDismiss: () => void,
  { by, takes }: Partial<Pick<SheetPull, "by" | "takes">> = {},
): () => void {
  const element = sheet as HTMLElement | null | undefined;
  if (typeof element?.addEventListener !== "function") return () => {};
  return pullSheet(element, {
    by,
    takes: takes ?? ((down, on) => !scrollsOn(on, element, down)),
    released: (release) => {
      if (pulledAway(release, sheetLeavesAt(element))) onDismiss();
    },
  });
}
