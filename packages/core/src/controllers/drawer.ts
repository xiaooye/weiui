import {
  mergeDOMProps,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import { afterExit } from "../layer";
import { easeHeight } from "../panel-height";
import { pulledAway, pullSheet, scrollsOn } from "../press";
import { ROOM_SIZES, type RoomSize } from "../rooms";
import { createStore } from "../store";
import {
  createDialogController,
  type DialogContentOptions,
  type DialogController,
  type DialogOptions,
} from "./dialog";
import type { DisclosureState } from "./disclosure";
import {
  baseController,
  type Controller,
  capturePointer,
  type Live,
  live,
  lostPointer,
  ownerPrevented,
  pointerTaken,
  prevent,
  releasePointer,
  takePointer,
} from "./shared";

/**
 * The edge of the page a drawer slides in from. `start` and `end` follow the writing direction:
 * the left and the right in left to right text, the right and the left in right to left.
 */
export type DrawerSide = "left" | "right" | "top" | "bottom" | "start" | "end";
/**
 * Where a drawer stands on a wide window: at an edge; in the middle, as a dialog; or by the trigger
 * that opened it, as a popover, the page behind usable (in the middle when something else opened it).
 */
export type DrawerPlace = DrawerSide | "center" | "anchor";
/** What a drawer stands by: an element, its ID, or a function that gives it as the drawer opens. */
export type DrawerAnchor = Element | string | (() => Element | null | undefined);

/** What a swipe reads from a pointer event. Structural, as Core reads every event. */
export interface SwipePointerEvent extends WeiUIEvent {
  pointerId?: number;
  pointerType?: string;
  button?: number;
  clientX?: number;
  clientY?: number;
  /** When the event happened, in milliseconds: the speed of a flick is measured from it. */
  timeStamp?: number;
}

export interface SwipeDismissState {
  /** How far the element is dragged toward the edge it leaves by, in pixels; 0 while not dragged. */
  offset: number;
}
export interface SwipeDismissOptions {
  /** The edge the element came in from, and so leaves by. Give an accessor when it can change. */
  side: DrawerSide | (() => DrawerSide);
  /** Whether a drag may start now; asked as each one starts. @default always */
  enabled?: () => boolean;
  /** Called when a drag is released far enough, or fast enough, toward the edge. */
  onDismiss: () => void;
  /**
   * Reads the writing direction an element is laid out in, which `start` and `end` follow.
   * @default left to right
   */
  direction?: (element: unknown) => "ltr" | "rtl";
}
export interface SwipeDismissController extends Controller<SwipeDismissState> {
  /** The listeners that follow the drag, and while it lasts the transform that shows it. */
  getSwipeProps(): WeiDOMProps;
}

/** A release this far toward the edge dismisses, in pixels. */
const DISMISS_DISTANCE = 50;
/**
 * A flick dismisses too: this fast (pixels per millisecond) — with at least this much travel, so
 * that a stray tap, timed coarsely, does not count as one.
 */
const FLICK_SPEED = 0.3;
const FLICK_DISTANCE = 10;
/** How far a press goes, in pixels, before its direction says whether it is a swipe or a scroll. */
const START_DISTANCE = 10;

/** A press in one of these is the field's: it moves the caret, selects, drags a range's thumb. */
const FIELDS = "input, textarea, select, [contenteditable]";

/**
 * Whether a mouse dragged from `element` selects text: it holds some, not kept from selection. The
 * page's selection cannot say so yet as the drag starts: the browser updates it after the event.
 */
function selectsText(element: Partial<Element> | null | undefined): boolean {
  const texts = Array.from(element?.childNodes ?? []).filter((node) => node.nodeType === 3);
  if (!texts.some((node) => node.textContent?.trim())) return false;
  const style = element?.ownerDocument?.defaultView?.getComputedStyle(element as Element);
  return (style?.userSelect || style?.webkitUserSelect) !== "none";
}

/** Whether text is selected on the page `element` is on. */
function hasSelection(element: unknown): boolean {
  const page = (element as Partial<Element> | null | undefined)?.ownerDocument;
  return page?.getSelection?.()?.isCollapsed === false;
}

/**
 * Drag to dismiss: an element that came in from `side` follows a pointer dragged back toward that
 * edge — never past where it rests — and is dismissed when let go far enough, or flicked. A press
 * that is something else's is left to it: a field's, a part's that drags itself (a slider's thumb),
 * a scroll, a mouse selecting text.
 */
export function createSwipeDismissController(options: SwipeDismissOptions): SwipeDismissController {
  const store = createStore<SwipeDismissState>({ offset: 0 });
  const side = () => live(options.side);
  const horizontal = () => side() !== "top" && side() !== "bottom";
  /** Whether the edge is the right or the bottom one, as `start` and `end` stand in `element`. */
  const farEdge = (element: unknown) => {
    const current = side();
    if (current === "start" || current === "end") {
      const toTheRight = (options.direction?.(element) ?? "ltr") === "rtl";
      return current === "start" ? toTheRight : !toTheRight;
    }
    return current === "right" || current === "bottom";
  };
  /** The part of a movement that goes toward the edge; the rest is ignored. */
  const towardEdge = (delta: number, element: unknown) =>
    farEdge(element) ? Math.max(0, delta) : Math.min(0, delta);
  let drag: {
    pointerId: number;
    element: unknown;
    startX: number;
    startY: number;
    startTime: number;
    x: number;
    y: number;
    time: number;
    captured: boolean;
  } | null = null;
  const travel = (current: NonNullable<typeof drag>) =>
    towardEdge(
      horizontal() ? current.x - current.startX : current.y - current.startY,
      current.element,
    );

  const end = (event: SwipePointerEvent, canceled = false) => {
    const current = drag;
    if (current === null || event.pointerId !== current.pointerId) return;
    drag = null;
    if (!current.captured) return;
    store.setState({ offset: 0 });
    releasePointer(current.element, current.pointerId);
    if (canceled) return;
    const distance = Math.abs(travel(current));
    const speed = distance / Math.max(1, current.time - current.startTime);
    if (distance >= DISMISS_DISTANCE || (speed >= FLICK_SPEED && distance >= FLICK_DISTANCE))
      options.onDismiss();
  };

  return {
    ...baseController(store),
    getSwipeProps: () => {
      const offset = store.getState().offset;
      const listeners = {
        pointerdown: (event: SwipePointerEvent) => {
          if (drag?.captured && drag.pointerId !== event.pointerId) return;
          // An earlier press that never became a swipe may have ended off the element, unheard.
          drag = null;
          if (options.enabled?.() === false) return;
          // A mouse drags with its main button only; touch and pen with any contact.
          const mouse = event.pointerType === "mouse";
          if (mouse && event.button !== 0) return;
          const { pointerId, clientX, clientY } = event;
          if (pointerId === undefined || clientX === undefined || clientY === undefined) return;
          const pressed = event.target as Partial<Element> | null | undefined;
          if (pointerTaken(event) || pressed?.closest?.(FIELDS) || (mouse && selectsText(pressed)))
            return;
          takePointer(event);
          const time = event.timeStamp ?? 0;
          drag = {
            pointerId,
            element: event.currentTarget,
            startX: clientX,
            startY: clientY,
            startTime: time,
            x: clientX,
            y: clientY,
            time,
            captured: false,
          };
        },
        pointermove: (event: SwipePointerEvent) => {
          if (drag === null || event.pointerId !== drag.pointerId) return;
          const mouse = event.pointerType === "mouse";
          const { buttons } = event as SwipePointerEvent & { buttons?: unknown };
          // A mouse with no button down was let go off the element, unheard.
          if (mouse && buttons === 0) {
            end(event, true);
            return;
          }
          drag.x = event.clientX ?? drag.x;
          drag.y = event.clientY ?? drag.y;
          drag.time = event.timeStamp ?? drag.time;
          if (!drag.captured) {
            // Meanwhile a part inside it took the press: a row swiped along, one held for its menu.
            if (pointerTaken(event)) {
              end(event, true);
              return;
            }
            const dx = Math.abs(drag.x - drag.startX);
            const dy = Math.abs(drag.y - drag.startY);
            if (Math.max(dx, dy) < START_DISTANCE) return;
            // Across the way out it is a scroll; with text selected, the mouse is selecting.
            if ((horizontal() ? dy > dx : dx > dy) || (mouse && hasSelection(drag.element))) {
              end(event, true);
              return;
            }
            if (travel(drag) === 0) return;
            drag.captured = true;
            capturePointer(event);
          }
          store.setState({ offset: travel(drag) });
        },
        pointerup: (event: SwipePointerEvent) => end(event),
        lostpointercapture: (event: SwipePointerEvent) => {
          if (lostPointer(event)) end(event, true);
        },
        pointercancel: (event: SwipePointerEvent) => end(event, true),
      };
      // The transform only while dragged, so as not to fight the stylesheet's own animation.
      if (offset === 0) return { listeners };
      const transform = horizontal() ? `translateX(${offset}px)` : `translateY(${offset}px)`;
      return { listeners, style: { transform } };
    },
  };
}

/** Where a bottom drawer stops: a share of the page's height, or all but a strip at its top. */
export type DrawerSnap = number | "full";
/** What a finger pulls a bottom drawer by. */
export type DrawerDragFrom = "anywhere" | "handle";

export interface DrawerState extends DisclosureState {
  /** How far the open drawer is dragged toward its edge, in pixels; 0 while not dragged. */
  dragOffset: number;
  /** Which of its `snapPoints` it was pulled to, or its handle took it to, since it opened. */
  snap?: DrawerSnap;
  /** Whether the window is a wide one, of a drawer that says where it stands there (`wide`). */
  wide: boolean;
}
export interface DrawerOptions extends Omit<DialogOptions, "component"> {
  /** Give an accessor when the owner can change it. @default "right" */
  side?: DrawerSide | (() => DrawerSide);
  /**
   * Where it stands instead while the window is wide: `"end"`, a sheet along the side, or
   * `"center"`, a dialog. It is the same drawer: what it holds, its focus and where it is scrolled to
   * stay as the window is made wider or narrower. @default its `side`
   */
  wide?: Live<DrawerPlace | undefined>;
  /**
   * What it stands by with `wide="anchor"`, whatever opened it. @default its trigger, when that did
   */
  anchor?: Live<DrawerAnchor | null | undefined>;
  /** The side of it a drawer that stands by something is on. @default "bottom" */
  anchorSide?: Live<"top" | "bottom" | "start" | "end" | undefined>;
  /** Where it lines up along that side. @default "end" */
  anchorAlign?: Live<"start" | "center" | "end" | undefined>;
  /**
   * Whether Escape, and the phone's own way back, take a drawer that has a way back (`onBack`) one
   * step back rather than close it. @default true
   */
  backOnDismiss?: Live<boolean>;
  /**
   * Whether something in it would be lost, what was typed: a press outside, a swipe, its handle,
   * Escape and the phone's way back then leave it open and tell `onDismissBlocked`. Its close button
   * and its owner close it as ever. @default false
   */
  dirty?: Live<boolean | (() => boolean) | undefined>;
  /** It was asked to close and stayed open, being `dirty`: the moment to ask the reader. */
  onDismissBlocked?: () => void;
  /** From which width of the window on it is wide. @default "sm", 40rem */
  wideFrom?: Live<RoomSize | undefined>;
  /**
   * The heights a bottom drawer stops at, each a share of the page's (`0.65`), or `"full"`: up to a
   * strip at the top of the page. It opens at the first. @default as tall as what it holds
   */
  snapPoints?: Live<readonly DrawerSnap[] | undefined>;
  /** Which of `snapPoints` it stops at, for an owner that holds the state itself. */
  snap?: () => DrawerSnap | undefined;
  /**
   * Called with the one of `snapPoints` a finger or its handle takes it to, and with the first as it
   * closes from another: it opens there again.
   */
  onSnapChange?: (snap: DrawerSnap) => void;
  /**
   * What a finger pulls it by: `"handle"`, a bottom drawer's handle and the bar of its title alone;
   * `"anywhere"`, whatever in it does not scroll that way as well. @default "anywhere"
   */
  dragFrom?: Live<DrawerDragFrom>;
  /** Whether a drag toward the drawer's edge may dismiss it; asked as each drag starts. @default always */
  swipeable?: () => boolean;
  /** See `SwipeDismissOptions.direction`. */
  direction?: (element: unknown) => "ltr" | "rtl";
}
export interface DrawerContentOptions extends DialogContentOptions {
  /** Whether it shows a title of its own, which names it. */
  titled?: boolean;
  /** Goes one step back, where there is one. */
  onBack?: () => void;
}
/**
 * A drawer is a modal dialog that slides in from an edge of the page, and can be dragged back out
 * through it. It has no description part, and unless it shows a title its owner names it. One at the
 * bottom is a sheet once it has a handle, a body, a title or `snapPoints`: as tall as what it holds,
 * or as they say, and pulled by a finger.
 */
export interface DrawerController
  extends Omit<DialogController, "getState" | "subscribe" | "getDescriptionProps">,
    Controller<DrawerState> {
  /** Where it stands now. */
  getSide(): DrawerPlace;
  /** Whether it stands where `wide` says. */
  isWide(): boolean;
  /** Whether it stands by its trigger. */
  isAnchored(): boolean;
  /** What it stands by: its `anchor`, else the trigger the runtime knows. */
  getAnchor(trigger?: unknown): Element | undefined;
  getAnchorSide(): "top" | "bottom" | "start" | "end";
  getAnchorAlign(): "start" | "center" | "end";
  /** Escape, or the browser's ask to close it: one step back, or closed, or kept if `dirty`. */
  dismiss(): void;
  /** For a runtime to call while it has `wide`: follows the window's width. Returns what stops it. */
  watchWide(): () => void;
  /**
   * For a runtime to call with the open content: it remembers how far each step is scrolled, and
   * goes smoothly to the height of what it holds. Returns what stops it.
   */
  holdSteps(content: unknown): () => void;
  /**
   * For a runtime to call once it has rendered another `step`: one that was there before is scrolled
   * to where it was, a new one to its top, and the focus stays in the drawer.
   */
  showStep(content: unknown, step: string | undefined): void;
  /** Which of its `snapPoints` it stops at: nothing without them. */
  getSnap(): DrawerSnap | undefined;
  /** The shares of the page's height it takes where it stops now and at its lowest `snapPoints`. */
  getShares(): { readonly now: number; readonly lowest: number } | undefined;
  /** Whether one of its `snapPoints` is higher than where it stops now. */
  canExpand(): boolean;
  /**
   * For a runtime to call with the open content of a bottom drawer: if it is a sheet, a finger pulls
   * it, and focus stays in it as one step takes the place of another. Gives back the way to stop.
   */
  holdSheet(content: unknown): () => void;
  getContentProps(options?: DrawerContentOptions): WeiDOMProps;
  /** The bar at its top that holds the way back and its title. */
  getBarProps(): WeiDOMProps;
  /** The button back to what the drawer held before. */
  getBackProps(onBack?: () => void): WeiDOMProps;
  /** The button a finger pulls it by, which a press takes to the next height, or closes. */
  getHandleProps(): WeiDOMProps;
  /** The part of it that scrolls. */
  getBodyProps(): WeiDOMProps;
}

/** The stops from the lowest up, each once. */
function stopsUp(stops: readonly DrawerSnap[]): DrawerSnap[] {
  const height = (stop: DrawerSnap) => (stop === "full" ? Number.MAX_VALUE : stop);
  return [...new Set(stops)].sort((a, b) => height(a) - height(b));
}

/** Which of `downs`, how far down each stop is from the lowest up, the panel goes to from `at`. */
function stopFrom(at: number, flickedUp: boolean, downs: readonly number[]): number {
  if (flickedUp) {
    const above = downs.findIndex((down) => down < at);
    return above < 0 ? downs.length - 1 : above;
  }
  const away = downs.map((down) => Math.abs(down - at));
  return away.indexOf(Math.min(...away));
}

/** How far down `element` is from where it is laid out, in pixels, half-way there or not. */
function downNow(element: HTMLElement): number {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  // `translate` is an x and a y; `transform` a matrix, whose sixth number is its y.
  const [, y = ""] = style?.translate?.split(" ") ?? [];
  const slid = style?.transform?.split(",")[5] ?? "";
  return (Number.parseFloat(y) || 0) + (Number.parseFloat(slid) || 0);
}

const COMPONENT = "drawer";
/** What a finger pulls a sheet by whichever way it goes. */
const GRIPS = [partSelector(COMPONENT, "handle"), partSelector(COMPONENT, "bar")].join();
/** With one of these in it, a bottom drawer is a sheet. */
const SHEET_PARTS = `${GRIPS}, ${partSelector(COMPONENT, "body")}`;

export function createDrawerController(options: DrawerOptions): DrawerController {
  const own = createStore<Pick<DrawerState, "snap" | "wide">>({ snap: undefined, wide: false });
  const isWide = () => own.getState().wide && live(options.wide) !== undefined;
  /** Whether its trigger opened it last. */
  let byTrigger = false;
  const getSide = (): DrawerPlace => {
    const wide = isWide() ? live(options.wide) : undefined;
    if (wide === "anchor" && !byTrigger && !live(options.anchor)) return "center";
    return wide ?? live(options.side ?? "right");
  };
  // Modal unless its owner says otherwise (`modal`, as a dialog's).
  const dialog = createDialogController({ ...options, component: COMPONENT });
  const isModal = () => dialog.isModal() && getSide() !== "anchor";
  /** The way back of the step it shows, as the runtime last rendered it. */
  let back: (() => void) | undefined;
  /** Whether it is to stay open for what would be lost: its owner is told then. */
  const keeps = () => {
    const given = live(options.dirty);
    if (!(typeof given === "function" ? given() : given)) return false;
    options.onDismissBlocked?.();
    return true;
  };
  /** Pulled away, or its handle pressed. */
  const leave = () => {
    if (!keeps()) dialog.close();
  };
  /** What Escape does before it closes: whether that was all. */
  const stepsBack = () => {
    if (!back || !live(options.backOnDismiss ?? true)) return keeps();
    back();
    return true;
  };

  /* Where it stops. */
  /** Where it was as it closed: there it stays on its way out. */
  let left: DrawerSnap | undefined;
  const points = () => live(options.snapPoints) ?? [];
  const getSnap = () => {
    if (left !== undefined && !dialog.isOpen()) return left;
    // An attribute on the page gives a number as its text.
    const wanted = String(options.snap?.() ?? own.getState().snap);
    return points().find((stop) => String(stop) === wanted) ?? points()[0];
  };
  const setSnap = (snap: DrawerSnap) => {
    if (snap === getSnap()) return;
    if (options.snap?.() === undefined) own.setState({ ...own.getState(), snap });
    options.onSnapChange?.(snap);
  };
  /** The next one up from where it is. */
  const higher = () => {
    const snap = getSnap();
    const stops = stopsUp(points());
    return snap === undefined ? undefined : stops[stops.indexOf(snap) + 1];
  };

  /* How it is pulled. */
  /** The content of an open bottom drawer, while the runtime has it held. */
  let panel: HTMLElement | undefined;
  const isSheet = () =>
    panel !== undefined &&
    (points().length > 0 || Array.from(panel.children).some((part) => part.matches(SHEET_PARTS)));
  const byHandle = () => live(options.dragFrom ?? "anywhere") === "handle";
  const swipeable = () => dialog.isOpen() && (options.swipeable?.() ?? true);
  const swipe = createSwipeDismissController({
    side: () => {
      const side = getSide();
      return side === "center" || side === "anchor" ? "bottom" : side;
    },
    // In the middle, and by its trigger, there is no edge to leave by.
    enabled: () =>
      swipeable() && !byHandle() && !isSheet() && getSide() !== "center" && getSide() !== "anchor",
    onDismiss: leave,
    direction: options.direction,
  });
  const hold = (sheet: HTMLElement) => {
    /** How far down it was as the pull began, and each of its stops is. */
    let from = 0;
    let downs: number[] = [];
    return pullSheet(sheet, {
      takes: (down, on) => {
        if (!isSheet() || !swipeable()) return false;
        if (on?.closest(GRIPS)) return true;
        // What scrolls, or has been scrolled, keeps the finger.
        if (byHandle() || scrollsOn(on, sheet, true)) return false;
        return down || (higher() !== undefined && !scrollsOn(on, sheet, false));
      },
      stands: () => {
        const page = sheet.ownerDocument.defaultView?.innerHeight ?? 0;
        from = downNow(sheet);
        downs = stopsUp(points()).map((stop) =>
          stop === "full" ? 0 : Math.max(0, sheet.offsetHeight - stop * page),
        );
        return [from, downs[downs.length - 1] ?? 0];
      },
      released: (release, at) => {
        // Down by a third of what it showed, or flicked that way, it goes.
        if (pulledAway(release, (sheet.offsetHeight - from) / 3)) return leave();
        const up = { distance: -release.distance, speed: -release.speed };
        const stop = stopsUp(points())[
          stopFrom(at, pulledAway(up, Number.POSITIVE_INFINITY), downs)
        ];
        if (stop !== undefined) setSnap(stop);
      },
    });
  };
  /** What had the focus goes with the step it was in: the sheet has it then, under its new title. */
  const keepFocus = (sheet: HTMLElement) => {
    const page = sheet.ownerDocument;
    const view = page.defaultView;
    const look = () => {
      if (dialog.isOpen() && dialog.isModal() && isSheet() && page.activeElement === page.body)
        sheet.focus({ preventScroll: true });
    };
    // What gives focus back itself, a menu that closed, has done so by the next frame.
    const watch = view && new view.MutationObserver(() => void view.requestAnimationFrame(look));
    watch?.observe(sheet, { childList: true, subtree: true });
    return () => watch?.disconnect();
  };

  // One snapshot of all, replaced only when one changes: a runtime may compare it by identity.
  const read = (): DrawerState => ({
    open: dialog.getState().open,
    dragOffset: swipe.getState().offset,
    ...own.getState(),
  });
  let snapshot = read();
  const getState = () => {
    const now = read();
    if (
      snapshot.open !== now.open ||
      snapshot.dragOffset !== now.dragOffset ||
      snapshot.snap !== now.snap ||
      snapshot.wide !== now.wide
    )
      snapshot = now;
    return snapshot;
  };
  /* Its steps. */
  /** How far down each step was scrolled, and which one shows. */
  const tops = new Map<string, number>();
  let shownStep = "";
  const scrollerOf = (content: HTMLElement) =>
    content.querySelector<HTMLElement>(partSelector(COMPONENT, "body")) ?? content;
  const elementOf = (content: unknown) => {
    const element = content as HTMLElement | null | undefined;
    return typeof element?.addEventListener === "function" ? element : undefined;
  };
  return {
    ...dialog,
    isModal,
    isAnchored: () => getSide() === "anchor",
    getAnchor: (trigger) => {
      let given: unknown = live(options.anchor);
      if (typeof given === "function") given = given();
      if (typeof given === "string")
        given = typeof document === "undefined" ? undefined : document.getElementById(given);
      return (given ?? trigger ?? undefined) as Element | undefined;
    },
    getAnchorSide: () => live(options.anchorSide) ?? "bottom",
    getAnchorAlign: () => live(options.anchorAlign) ?? "end",
    dismiss: () => {
      if (dialog.isOpen() && !stepsBack()) dialog.close();
    },
    interactOutside: (event = {}, onInteractOutside) => {
      if (dialog.isOpen() && !ownerPrevented(event, onInteractOutside)) leave();
    },
    getTriggerProps: () => {
      const props = dialog.getTriggerProps();
      const press = props.listeners?.click;
      return {
        ...props,
        listeners: {
          ...props.listeners,
          click: (event) => {
            if (!dialog.isOpen()) byTrigger = true;
            press?.(event);
          },
        },
      };
    },
    isWide,
    watchWide: () => {
      if (typeof matchMedia !== "function") return () => {};
      const from = ROOM_SIZES[live(options.wideFrom) ?? "sm"] / 16;
      const query = matchMedia(`(width >= ${from}rem)`);
      const look = () => {
        if (own.getState().wide !== query.matches)
          own.setState({ ...own.getState(), wide: query.matches });
      };
      look();
      query.addEventListener("change", look);
      return () => query.removeEventListener("change", look);
    },
    holdSteps: (content) => {
      const element = elementOf(content);
      if (!element) return () => {};
      tops.clear();
      const note = (event: Event) => {
        if (event.target === scrollerOf(element))
          tops.set(shownStep, (event.target as HTMLElement).scrollTop);
      };
      element.addEventListener("scroll", note, { capture: true, passive: true });
      // At the side it is as tall as the page; with stops it is as they say.
      const free = () =>
        (getSide() === "bottom" && points().length === 0) ||
        getSide() === "center" ||
        getSide() === "anchor";
      const still = free() ? easeHeight(element, () => getSide() === "bottom") : () => {};
      return () => {
        element.removeEventListener("scroll", note, { capture: true });
        still();
        // Where it stood it stays on its way out; whoever opens it next says anew.
        if (!dialog.isOpen())
          afterExit(element, () => {
            if (!dialog.isOpen()) byTrigger = false;
          });
      };
    },
    showStep: (content, step = "") => {
      if (step === shownStep) return;
      shownStep = step;
      const element = elementOf(content);
      if (!element || !dialog.isOpen()) return;
      scrollerOf(element).scrollTop = tops.get(step) ?? 0;
      const { activeElement, body } = element.ownerDocument;
      if (!activeElement || activeElement === body) element.focus({ preventScroll: true });
    },
    getState,
    subscribe: (listener) => {
      const stops = [dialog, swipe, own].map((each) => each.subscribe(() => listener(getState())));
      return () => {
        for (const stop of stops) stop();
      };
    },
    getSide,
    getSnap,
    getShares: () => {
      const share = (stop: DrawerSnap) => (stop === "full" ? 1 : stop);
      const [lowest] = stopsUp(points());
      if (getSide() !== "bottom" || lowest === undefined) return undefined;
      return { now: share(getSnap() ?? lowest), lowest: share(lowest) };
    },
    canExpand: () => higher() !== undefined,
    holdSheet: (content) => {
      const element = content as HTMLElement | null | undefined;
      if (typeof element?.addEventListener !== "function") return () => {};
      panel = element;
      left = undefined;
      const stops = [hold(element), keepFocus(element)];
      return () => {
        for (const stop of stops) stop();
        panel = undefined;
        // Off the page while open, it has not closed.
        if (dialog.isOpen()) return;
        const [first] = points();
        left = getSnap();
        if (first !== undefined) setSnap(first);
      };
    },
    getContentProps: (content = {}) => {
      back = content.onBack;
      const asked = content.onEscapeKeyDown;
      const given = dialog.getContentProps({
        ...content,
        modal: content.modal ?? isModal(),
        onEscapeKeyDown: (event) => {
          if (!ownerPrevented(event, asked) && stepsBack()) prevent(event);
        },
      });
      const props = mergeDOMProps(given, swipe.getSwipeProps());
      // Untitled, it is its owner's to name; described it never is.
      const unsaid = new Set(["aria-describedby", ...(content.titled ? [] : ["aria-labelledby"])]);
      const attributes = Object.entries(props.attributes ?? {}).filter(
        ([name]) => !unsaid.has(name),
      );
      return {
        ...props,
        attributes: {
          ...Object.fromEntries(attributes),
          "data-side": getSide(),
          "data-wide": isWide() ? "" : undefined,
          "data-snap": getSide() === "bottom" ? getSnap() : undefined,
        },
      };
    },
    getBarProps: () => ({ attributes: semanticPart(COMPONENT, "bar") }),
    getBackProps: (onBack) => ({
      attributes: { ...semanticPart(COMPONENT, "back"), type: "button" },
      listeners: { click: () => onBack?.() },
    }),
    getHandleProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "handle"), type: "button" },
      listeners: {
        click: () => {
          const [lowest, second] = stopsUp(points());
          if (lowest === undefined || second === undefined) leave();
          else setSnap(higher() ?? lowest);
        },
      },
    }),
    getBodyProps: () => ({ attributes: semanticPart(COMPONENT, "body") }),
  };
}
