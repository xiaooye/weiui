import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  capturePointer,
  type Live,
  live,
  type Point,
  pageTimers,
  pointOf,
  type Scheduler,
  timeOf,
} from "./shared";

/* The queue: the toasts waiting to be shown, in the order they came. */

/** What the queue needs of a toast. An owner's toast may carry anything more. */
export interface ToastEntry {
  id: string;
  /** How long the toast stays, in milliseconds, once shown; 0 or less stays until dismissed. */
  duration: number;
}

/** A toast to add: the queue gives it its ID, and a duration when it has none. */
export type ToastInput<Toast extends ToastEntry> = Omit<Toast, "id" | "duration"> & {
  duration?: number;
};

export interface ToastQueueState<Toast extends ToastEntry = ToastEntry> {
  toasts: readonly Toast[];
}

export interface ToastQueueOptions {
  /** The start of each toast's ID. @default "toast" */
  idPrefix?: string;
  /** How long a toast with no duration of its own stays, in milliseconds. @default 5000 */
  defaultDuration?: number;
  /** The most toasts kept at once: a toast added past it drops the oldest. @default no limit */
  limit?: Live<number>;
  /** How `dismissAfter` waits. @default the page's timers */
  scheduler?: Scheduler;
}

export interface ToastQueue<Toast extends ToastEntry = ToastEntry>
  extends Controller<ToastQueueState<Toast>> {
  /** The toasts, oldest first. The same array until the queue changes. */
  getToasts(): readonly Toast[];
  /** Adds a toast and returns its ID. */
  add(toast: ToastInput<Toast>): string;
  /** Changes a toast's fields. */
  update(id: string, patch: Partial<Omit<Toast, "id">>): void;
  dismiss(id: string): void;
  dismissAll(): void;
  /** Dismisses a toast after `ms`, whether or not it is shown; returns the way to call it off. */
  dismissAfter(id: string, ms: number): () => void;
}

export function createToastQueue<Toast extends ToastEntry = ToastEntry>(
  options: ToastQueueOptions = {},
): ToastQueue<Toast> {
  const store = createStore<ToastQueueState<Toast>>({ toasts: [] });
  const set = (toasts: readonly Toast[]) => store.setState({ toasts });
  const getToasts = () => store.getState().toasts;
  let counter = 0;

  const dismiss = (id: string) => set(getToasts().filter((toast) => toast.id !== id));

  return {
    ...baseController(store),
    getToasts,
    add: (input) => {
      counter += 1;
      const id = `${options.idPrefix ?? "toast"}-${counter}`;
      // The input is a toast without its ID; with one, it is a whole toast of the owner's kind.
      const toast = { ...input, id, duration: input.duration ?? options.defaultDuration ?? 5000 };
      const limit = live(options.limit ?? Number.POSITIVE_INFINITY);
      const toasts = [...getToasts(), toast as unknown as Toast];
      set(toasts.length > limit ? toasts.slice(toasts.length - Math.max(0, limit)) : toasts);
      return id;
    },
    update: (id, patch) =>
      set(getToasts().map((toast) => (toast.id === id ? { ...toast, ...patch } : toast))),
    dismiss,
    dismissAll: () => set([]),
    dismissAfter: (id, ms) => (options.scheduler ?? pageTimers)(() => dismiss(id), ms),
  };
}

/* The region the toasts are shown in. */

export type ToastPosition =
  "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

export interface ToasterState {
  /** Whether the stack is spread out: it is while the pointer is over it. */
  expanded: boolean;
}

export interface ToasterOptions {
  /** @default "bottom-right" */
  position?: Live<ToastPosition>;
}

export interface ToasterController extends Controller<ToasterState> {
  getViewportProps(): WeiDOMProps;
}

export function createToasterController(options: ToasterOptions = {}): ToasterController {
  const store = createStore<ToasterState>({ expanded: false });
  const expand = (expanded: boolean) => store.setState({ expanded });
  return {
    ...baseController(store),
    getViewportProps: () => {
      const { expanded } = store.getState();
      return {
        attributes: {
          ...semanticPart("toast", "viewport", { state: expanded ? "expanded" : "stacked" }),
          role: "region",
          "aria-label": "Notifications",
          "data-position": live(options.position ?? "bottom-right"),
          "data-expanded": expanded ? "" : undefined,
        },
        listeners: {
          mouseenter: () => expand(true),
          mouseleave: () => expand(false),
        },
      };
    },
  };
}

/* One toast: its timer, its swipe, its parts. */

export interface ToastState {
  /** Whether its timer stands still: the pointer is over it, or focus is in it. */
  paused: boolean;
  /** How far a swipe has carried it from where it sits, while one is under way. */
  offset: Point | null;
}

export interface ToastOptions {
  /** How long it stays once shown, in milliseconds; 0 or less stays until dismissed. @default 0 */
  duration?: Live<number>;
  /** The toast asks to go: its time ran out, it was swiped away, closed, or its action taken. */
  onDismiss: () => void;
  /** How the toast waits. @default the page's timers */
  scheduler?: Scheduler;
  /** What time it is, in milliseconds, for a timer paused part-way. @default the clock */
  now?: () => number;
  /** Whether the reader asked for less motion: the toast then cannot be swiped. */
  reducedMotion?: () => boolean;
}

/** Where a toast sits in the stack, for its style. */
export interface ToastPlacement {
  /** Its place in the queue, oldest first. */
  index: number;
  /** How many toasts there are. */
  total: number;
  /** Whether the stack is spread out. */
  expanded: boolean;
}

export interface ToastController extends Controller<ToastState> {
  /** The toast is shown: its timer starts with the full duration, `duration`'s by default. */
  start(duration?: number): void;
  /** The toast is no longer shown: its timer is called off. */
  stop(): void;
  /** Stands its timer still, keeping the time left. */
  pause(): void;
  /** Starts its timer again with the time left. */
  resume(): void;
  getRootProps(placement: ToastPlacement): WeiDOMProps;
  getContentProps(): WeiDOMProps;
  getTitleProps(): WeiDOMProps;
  getDescriptionProps(): WeiDOMProps;
  /** The action's button: it runs `onAction`, then dismisses the toast. */
  getActionProps(onAction: () => void): WeiDOMProps;
  getCloseProps(): WeiDOMProps;
}

/** A swipe this far, in pixels, dismisses the toast. */
const SWIPE_DISTANCE = 50;
/** A flick this fast, in pixels per millisecond, over at least `FLICK_DISTANCE`, dismisses too. */
const FLICK_SPEED = 0.3;
const FLICK_DISTANCE = 10;

/** What Core reads off a pointer or focus event, structurally. */
interface EventFields {
  pointerId?: unknown;
  pointerType?: unknown;
  button?: unknown;
  relatedTarget?: unknown;
}

interface Swipe {
  pointerId: unknown;
  start: Point;
  startedAt: number;
  last: Point;
  lastAt: number;
  element: unknown;
}

/** Lets go of a pointer `capturePointer` held. Not every environment can, nor need it. */
function releasePointer(element: unknown, pointerId: unknown): void {
  const target = element as Partial<{ releasePointerCapture(id: number): void }> | null;
  if (typeof pointerId !== "number" || typeof target?.releasePointerCapture !== "function") return;
  try {
    target.releasePointerCapture(pointerId);
  } catch {
    // A pointer that was never captured cannot be released, and need not be.
  }
}

/** Whether focus moving to `next` stays inside `element`. */
function holds(element: unknown, next: unknown): boolean {
  const contains = (element as { contains?: unknown } | null)?.contains;
  return next != null && typeof contains === "function" && contains.call(element, next) === true;
}

export function createToastController(options: ToastOptions): ToastController {
  const schedule = options.scheduler ?? pageTimers;
  const now = options.now ?? (() => Date.now());
  const store = createStore<ToastState>({ paused: false, offset: null });
  const patch = (next: Partial<ToastState>) => store.setState((state) => ({ ...state, ...next }));

  let cancel: (() => void) | undefined;
  let startedAt: number | undefined;
  let remaining = 0;
  /** Why the timer stands still: the pointer over the toast, focus inside it. */
  let hovered = false;
  let focused = false;
  let swipe: Swipe | null = null;

  const stop = () => {
    cancel?.();
    cancel = undefined;
  };
  const arm = (ms: number) => {
    stop();
    if (ms <= 0) return;
    startedAt = now();
    cancel = schedule(() => {
      cancel = undefined;
      options.onDismiss();
    }, ms);
  };
  const start = (duration = live(options.duration ?? 0)) => {
    remaining = duration;
    arm(remaining);
  };
  const pause = () => {
    // A timer that never ran has nothing to keep.
    if (startedAt === undefined || store.getState().paused) return;
    remaining = Math.max(0, remaining - (now() - startedAt));
    stop();
    patch({ paused: true });
  };
  const resume = () => {
    arm(remaining);
    patch({ paused: false });
  };
  /** The timer runs while neither the pointer nor focus is on the toast. */
  const settle = () => {
    if (hovered || focused) pause();
    else if (store.getState().paused) resume();
  };

  const endSwipe = (event: WeiUIEvent) => {
    const { pointerId } = event as WeiUIEvent & EventFields;
    if (swipe === null || swipe.pointerId !== pointerId) return;
    const { start: from, last, startedAt: began, lastAt, element } = swipe;
    swipe = null;
    patch({ offset: null });
    releasePointer(element, pointerId);
    const distance = Math.hypot(last.x - from.x, last.y - from.y);
    const speed = distance / Math.max(1, lastAt - began);
    if (distance >= SWIPE_DISTANCE || (speed >= FLICK_SPEED && distance >= FLICK_DISTANCE))
      options.onDismiss();
  };

  /** The stack's look: the newest in front, those behind it smaller and fainter. */
  const stackStyle = ({ index, total, expanded }: ToastPlacement) => {
    const { offset } = store.getState();
    if (offset !== null)
      return {
        transform: `translate(${offset.x}px, ${offset.y}px)`,
        opacity: Math.max(0.2, 1 - Math.hypot(offset.x, offset.y) / 200),
        "z-index": 200,
      };
    if (expanded) return undefined;
    const behind = total - 1 - index;
    return {
      transform: `translateY(${-behind * 4}px) scale(${1 - behind * 0.04})`,
      opacity: behind === 0 ? 1 : 0.85,
      "z-index": 100 - behind,
    };
  };

  return {
    ...baseController(store),
    start,
    stop,
    pause,
    resume,
    getRootProps: (placement) => {
      const { paused, offset } = store.getState();
      return {
        attributes: {
          ...semanticPart("toast", "root", { state: paused ? "paused" : "running" }),
          // Every toast interrupts, as it always has: a calmer `status` for some kinds is a choice
          // still to be made.
          role: "alert",
          "data-paused": paused ? "" : undefined,
          "data-dragging": offset ? "" : undefined,
        },
        listeners: {
          mouseenter: () => {
            hovered = true;
            settle();
          },
          mouseleave: () => {
            hovered = false;
            settle();
          },
          focus: () => {
            focused = true;
            settle();
          },
          blur: (event) => {
            if (holds(event.currentTarget, (event as WeiUIEvent & EventFields).relatedTarget))
              return;
            focused = false;
            settle();
          },
          pointerdown: (event) => {
            if (options.reducedMotion?.()) return;
            const { pointerId, pointerType, button } = event as WeiUIEvent & EventFields;
            if (pointerType === "mouse" && button !== 0) return;
            const point = pointOf(event);
            if (point === undefined) return;
            const at = timeOf(event);
            swipe = {
              pointerId,
              start: point,
              startedAt: at,
              last: point,
              lastAt: at,
              element: event.currentTarget,
            };
            capturePointer(event);
          },
          pointermove: (event) => {
            const point = pointOf(event);
            const { pointerId } = event as WeiUIEvent & EventFields;
            if (swipe === null || swipe.pointerId !== pointerId || point === undefined) return;
            swipe.last = point;
            swipe.lastAt = timeOf(event);
            patch({ offset: { x: point.x - swipe.start.x, y: point.y - swipe.start.y } });
          },
          pointerup: endSwipe,
          pointercancel: endSwipe,
        },
        style: stackStyle(placement),
      };
    },
    getContentProps: () => ({ attributes: semanticPart("toast", "content") }),
    getTitleProps: () => ({ attributes: semanticPart("toast", "title") }),
    getDescriptionProps: () => ({ attributes: semanticPart("toast", "description") }),
    getActionProps: (onAction) => ({
      attributes: { ...semanticPart("toast", "action"), type: "button" },
      listeners: {
        click: () => {
          onAction();
          options.onDismiss();
        },
      },
    }),
    getCloseProps: () => ({
      attributes: {
        ...semanticPart("toast", "close"),
        type: "button",
        "aria-label": "Close notification",
      },
      listeners: { click: () => options.onDismiss() },
    }),
  };
}
