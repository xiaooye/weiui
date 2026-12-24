import { mergeDOMProps, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { allowsMotion } from "../motion-preference";
import { createStore } from "../store";
import { createDialogController, type DialogController, type DialogOptions } from "./dialog";
import type { DisclosureState } from "./disclosure";
import {
  baseController,
  type Controller,
  capturePointer,
  live,
  lostPointer,
  pointerTaken,
  releasePointer,
  takePointer,
} from "./shared";

/**
 * The edge of the page a drawer slides in from. `start` and `end` follow the writing direction:
 * the left and the right in left to right text, the right and the left in right to left.
 */
export type DrawerSide = "left" | "right" | "top" | "bottom" | "start" | "end";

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
          if (options.enabled?.() === false || !allowsMotion(event.currentTarget)) return;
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
          if ((mouse && buttons === 0) || !allowsMotion(drag.element)) {
            end(event, true);
            return;
          }
          drag.x = event.clientX ?? drag.x;
          drag.y = event.clientY ?? drag.y;
          drag.time = event.timeStamp ?? drag.time;
          if (!drag.captured) {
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
        pointerup: (event: SwipePointerEvent) =>
          end(event, drag !== null && !allowsMotion(drag.element)),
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

export interface DrawerState extends DisclosureState {
  /** How far the open drawer is dragged toward its edge, in pixels; 0 while not dragged. */
  dragOffset: number;
}
export interface DrawerOptions extends Omit<DialogOptions, "component"> {
  /** Give an accessor when the owner can change it. @default "right" */
  side?: DrawerSide | (() => DrawerSide);
  /**
   * Whether a drag toward the drawer's edge may dismiss it; asked as each drag starts. The runtime
   * answers from what it knows of the reader, a preference for reduced motion. @default always
   */
  swipeable?: () => boolean;
  /** See `SwipeDismissOptions.direction`. */
  direction?: (element: unknown) => "ltr" | "rtl";
}
/**
 * A drawer is a modal dialog that slides in from an edge of the page, and can be dragged back out
 * through it. It has no title or description parts: its content is named by the owner.
 */
export interface DrawerController
  extends Omit<
      DialogController,
      "getState" | "subscribe" | "getTitleProps" | "getDescriptionProps"
    >,
    Controller<DrawerState> {
  getSide(): DrawerSide;
}

/** The dialog relationships a drawer's content does not have: it has no title or description. */
const UNNAMED = new Set(["aria-labelledby", "aria-describedby"]);

export function createDrawerController(options: DrawerOptions): DrawerController {
  const getSide = () => live(options.side ?? "right");
  // Modal unless its owner says otherwise (`modal`, as a dialog's).
  const dialog = createDialogController({ ...options, component: "drawer" });
  const swipe = createSwipeDismissController({
    side: getSide,
    enabled: () => dialog.isOpen() && (options.swipeable?.() ?? true),
    onDismiss: () => dialog.close(),
    direction: options.direction,
  });
  // One snapshot of both, replaced only when either changes: a runtime may compare it by identity.
  let snapshot: DrawerState = { open: dialog.getState().open, dragOffset: 0 };
  const getState = (): DrawerState => {
    const open = dialog.getState().open;
    const dragOffset = swipe.getState().offset;
    if (snapshot.open !== open || snapshot.dragOffset !== dragOffset)
      snapshot = { open, dragOffset };
    return snapshot;
  };
  return {
    ...dialog,
    getState,
    subscribe: (listener) => {
      const stopDialog = dialog.subscribe(() => listener(getState()));
      const stopSwipe = swipe.subscribe(() => listener(getState()));
      return () => {
        stopDialog();
        stopSwipe();
      };
    },
    getSide,
    getContentProps: (content) => {
      const props = mergeDOMProps(dialog.getContentProps(content), swipe.getSwipeProps());
      const attributes = Object.entries(props.attributes ?? {}).filter(
        ([name]) => !UNNAMED.has(name),
      );
      return {
        ...props,
        attributes: { ...Object.fromEntries(attributes), "data-side": getSide() },
      };
    },
  };
}
