import { isPartElement, ownParts, semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { type LocalizedOptions, localizedStrings, type ToastStrings, toastStrings } from "../i18n";
import { createStore } from "../store";
import {
  baseController,
  type Controller,
  capturePointer,
  DRAG_START_DISTANCE,
  holdsFocus,
  type Live,
  live,
  lostPointer,
  type Point,
  pageTimers,
  pointOf,
  releasePointer,
  type Scheduler,
  takePointer,
  timeOf,
  visibleTimers,
  watchHidden,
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

/* The page's toasts: the one queue every `toast()` call writes to and every toaster shows. */

/** How a toast of the page looks: plain, a success, an error, a warning, or a wait. */
export type ToastVariant = "default" | "success" | "destructive" | "warning" | "loading";

/** A button on a toast that does more than close it ("Undo"). */
export interface ToastAction {
  /** @remarks Visible label of the additional toast action, such as Undo. */
  label: string;
  /** @remarks Called when the user activates the toast action. */
  onClick: () => void;
}

/**
 * A toast of the page's queue. What its title and description are is the runtime's: text, which
 * every runtime renders, or a runtime's own content (React's nodes).
 */
export interface PageToast<Content = string> extends ToastEntry {
  title: Content;
  description?: Content;
  variant: ToastVariant;
  action?: ToastAction;
}

/** What a toast is shown with beside its title. */
export type ShowToastOptions<Content = string> = Partial<Omit<PageToast<Content>, "id" | "title">>;

/** What a toast that waits on a promise says while it waits, and once it has settled. */
export interface ToastPromiseMessages<Value, Content = string> {
  loading: Content;
  success: Content | ((value: Value) => Content);
  error: Content | ((error: unknown) => Content);
}

/** `toast()`: shows a toast on the page; its variants and `dismiss` beside it. Each returns the ID. */
export interface ShowToast<Content = string> {
  (title: Content, options?: ShowToastOptions<Content>): string;
  success(title: Content, options?: Omit<ShowToastOptions<Content>, "variant">): string;
  destructive(title: Content, options?: Omit<ShowToastOptions<Content>, "variant">): string;
  warning(title: Content, options?: Omit<ShowToastOptions<Content>, "variant">): string;
  /** Takes the toast `id` away; without an ID, every toast. */
  dismiss(id?: string): void;
  /**
   * A toast that waits on `promise`: it says `loading` until the promise settles, then its
   * `success` or `error` for 4 or 6 seconds. Returns the promise.
   */
  promise<Value>(
    promise: Promise<Value>,
    messages: ToastPromiseMessages<Value, Content>,
  ): Promise<Value>;
}

/**
 * The page's toasts, oldest first: what `toast()` adds and a toaster shows (unless it is given a
 * queue of its own). Creating it reads no clock and touches no page: importing Core is safe
 * anywhere. Its content is whatever the runtime's `toast()` was given.
 */
export const toastQueue: ToastQueue<PageToast<unknown>> = createToastQueue<PageToast<unknown>>({
  scheduler: visibleTimers,
});

const showToast =
  (variant: ToastVariant) =>
  (title: unknown, options: ShowToastOptions<unknown> = {}): string =>
    toastQueue.add({ title, variant, ...options });

/** A message the promise's outcome gives: the message itself, or what its function makes of it. */
const settled = <Value>(message: unknown, outcome: Value): unknown =>
  typeof message === "function" ? (message as (value: Value) => unknown)(outcome) : message;

/**
 * Shows a toast on the page (`toastQueue`), as every toaster on the page shows it. Its content is
 * the runtime's: text, or what the runtime renders.
 */
export const toast: ShowToast<unknown> = Object.assign(showToast("default"), {
  success: showToast("success"),
  destructive: showToast("destructive"),
  warning: showToast("warning"),
  dismiss: (id?: string) => {
    if (id === undefined) toastQueue.dismissAll();
    else toastQueue.dismiss(id);
  },
  promise: <Value>(promise: Promise<Value>, messages: ToastPromiseMessages<Value, unknown>) => {
    // It stays until the promise settles.
    const id = toastQueue.add({ title: messages.loading, variant: "loading", duration: 0 });
    promise.then(
      (value) => {
        toastQueue.update(id, {
          title: settled(messages.success, value),
          variant: "success",
          duration: 4000,
        });
        toastQueue.dismissAfter(id, 4000);
      },
      (error: unknown) => {
        toastQueue.update(id, {
          title: settled(messages.error, error),
          variant: "destructive",
          duration: 6000,
        });
        toastQueue.dismissAfter(id, 6000);
      },
    );
    return promise;
  },
});

/**
 * What a polite toast says as it is shown: the words its title and description read on the page.
 * `toast` is the toast's root element; its toaster's `announce` takes them.
 */
export function toastWords(toast: unknown): string {
  if (!isPartElement(toast)) return "";
  return ["title", "description"]
    .flatMap((part) => ownParts(toast, "toast", part))
    .map((element) => ((element as { textContent?: string | null }).textContent ?? "").trim())
    .filter((words) => words !== "")
    .join(" ");
}

/* The region the toasts are shown in. */

export type ToastPosition =
  "top-left" | "top-center" | "top-right" | "bottom-left" | "bottom-center" | "bottom-right";

export interface ToasterState<Content = string> {
  /** Whether the stack is spread out: it is while the pointer is over it. */
  expanded: boolean;
  /** What the announcer says now: the words of the last polite toast shown. */
  announcement: string;
  /** The toasts it shows, oldest first. */
  toasts: readonly PageToast<Content>[];
}

export interface ToasterOptions extends LocalizedOptions<ToastStrings> {
  /** @remarks The edge or corner of the viewport at which toasts appear.  @default "bottom-right" */
  position?: Live<ToastPosition>;
  /** The toasts it shows. @default the page's, `toastQueue`, which `toast()` writes to */
  queue?: ToastQueue<PageToast<unknown>>;
}

/**
 * The region a page's toasts are shown in. `Content` is what the runtime renders as a toast's
 * title and description: what its `toast()` calls give.
 */
export interface ToasterController<Content = string> extends Controller<ToasterState<Content>> {
  /** The toasts it shows, oldest first. */
  getToasts(): readonly PageToast<Content>[];
  /** Where the toast `id` sits in the stack: its place, how many there are, whether spread out. */
  getPlacement(id: string): ToastPlacement;
  /** Takes the toast `id` away. */
  dismiss(id: string): void;
  /** What takes the toast `id` away, for that toast's `onDismiss`. */
  dismissalOf(id: string): () => void;
  getViewportProps(): WeiDOMProps;
  /**
   * Says a polite toast's words (its title and description) through the announcer, as it is
   * shown. A toast added to the page already holding its words is not read as a live region; the
   * announcer, on the page from the start, is. The same words twice are said twice. An urgent
   * toast is an alert, read as it arrives: it is not announced here. Returns what takes the words
   * back as the toast goes: the announcer is emptied, unless it says another toast's words by then.
   */
  announce(text: string): () => void;
  /**
   * The announcer: a polite live region, visually hidden, rendered with the viewport from the
   * start and holding `getState().announcement`. Write its words with `createLiveText`.
   */
  getAnnouncerProps(): WeiDOMProps;
}

export function createToasterController<Content = string>(
  options: ToasterOptions = {},
): ToasterController<Content> {
  const store = createStore<Omit<ToasterState, "toasts">>({ expanded: false, announcement: "" });
  const text = localizedStrings(toastStrings, options);
  const queue = options.queue ?? toastQueue;
  // The queue holds what the runtime's `toast()` was given: the content its toaster renders.
  const getToasts = () => queue.getToasts() as readonly PageToast<Content>[];
  const expand = (expanded: boolean) => store.setState({ ...store.getState(), expanded });
  // One snapshot of its own state and the queue's, replaced only when either changes: a runtime
  // may compare it by identity.
  let snapshot: ToasterState<Content> = { ...store.getState(), toasts: getToasts() };
  const getState = (): ToasterState<Content> => {
    const { expanded, announcement } = store.getState();
    const toasts = getToasts();
    if (
      snapshot.expanded !== expanded ||
      snapshot.announcement !== announcement ||
      snapshot.toasts !== toasts
    )
      snapshot = { expanded, announcement, toasts };
    return snapshot;
  };
  return {
    getState,
    subscribe: (listener) => {
      const stopOwn = store.subscribe(() => listener(getState()));
      const stopQueue = queue.subscribe(() => listener(getState()));
      return () => {
        stopOwn();
        stopQueue();
      };
    },
    getToasts,
    getPlacement: (id) => {
      const toasts = getToasts();
      return {
        index: toasts.findIndex((each) => each.id === id),
        total: toasts.length,
        expanded: store.getState().expanded,
      };
    },
    dismiss: (id) => queue.dismiss(id),
    dismissalOf: (id) => () => queue.dismiss(id),
    announce: (words) => {
      const said = words.replace(/\s+/g, " ").trim();
      if (said === "") return () => {};
      const held = store.getState().announcement;
      // Said again: what the announcer holds must change for it to be said.
      const announcement = held === said ? `${said}\u00a0` : said;
      store.setState({ ...store.getState(), announcement });
      return () => {
        // Nothing is left behind of a toast that has gone, but another's words stay.
        if (store.getState().announcement === announcement)
          store.setState({ ...store.getState(), announcement: "" });
      };
    },
    getAnnouncerProps: () => ({
      attributes: {
        ...semanticPart("toast", "announcer"),
        "aria-live": "polite",
        "aria-atomic": "true",
      },
    }),
    getViewportProps: () => {
      const { expanded } = store.getState();
      return {
        attributes: {
          ...semanticPart("toast", "viewport", { state: expanded ? "expanded" : "stacked" }),
          role: "region",
          "aria-label": text.strings().region,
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
  /** Whether its timer stands still: the pointer over it, focus in it, or the page hidden. */
  paused: boolean;
  /** How far a swipe has carried it from where it sits, while one is under way. */
  offset: Point | null;
}

export interface ToastOptions extends LocalizedOptions<ToastStrings> {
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
  /**
   * Whether the toast interrupts: an error or a warning, announced at once as an `alert`. Any
   * other toast waits its turn, a `status` announced politely. @default false
   */
  urgent?: Live<boolean>;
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
  /** Whether the press has become a drag and taken the pointer (`DRAG_START_DISTANCE`). */
  captured: boolean;
}

export function createToastController(options: ToastOptions): ToastController {
  const schedule = options.scheduler ?? pageTimers;
  const now = options.now ?? (() => Date.now());
  const store = createStore<ToastState>({ paused: false, offset: null });
  const text = localizedStrings(toastStrings, options);
  const patch = (next: Partial<ToastState>) => store.setState((state) => ({ ...state, ...next }));

  let cancel: (() => void) | undefined;
  let startedAt: number | undefined;
  let remaining = 0;
  /** Why the timer stands still: the pointer over the toast, focus inside it, the page hidden. */
  let hovered = false;
  let focused = false;
  let hidden = false;
  let unwatch: (() => void) | undefined;
  let swipe: Swipe | null = null;

  const disarm = () => {
    cancel?.();
    cancel = undefined;
    startedAt = undefined;
  };
  const arm = (ms: number) => {
    disarm();
    if (ms <= 0) return;
    startedAt = now();
    cancel = schedule(() => {
      disarm();
      options.onDismiss();
    }, ms);
  };
  const pause = () => {
    // A timer that never ran has nothing to keep.
    if (startedAt === undefined || store.getState().paused) return;
    // Something is always left: a timer overdue on a frozen page still has to run out.
    remaining = Math.max(1, remaining - (now() - startedAt));
    disarm();
    patch({ paused: true });
  };
  const resume = () => {
    arm(remaining);
    patch({ paused: false });
  };
  /** The timer runs while neither the pointer nor focus is on the toast, and the page is seen. */
  const settle = () => {
    if (hovered || focused || hidden) pause();
    else if (store.getState().paused) resume();
  };
  const start = (duration = live(options.duration ?? 0)) => {
    remaining = duration;
    if (store.getState().paused) patch({ paused: false });
    arm(remaining);
    unwatch ??= watchHidden((isHidden) => {
      hidden = isHidden;
      settle();
    });
    settle();
  };
  const stop = () => {
    disarm();
    unwatch?.();
    unwatch = undefined;
  };

  const endSwipe = (event: WeiUIEvent, canceled = false) => {
    const { pointerId } = event as WeiUIEvent & EventFields;
    if (swipe === null || swipe.pointerId !== pointerId) return;
    const { start: from, last, startedAt: began, lastAt, element, captured } = swipe;
    swipe = null;
    patch({ offset: null });
    if (captured) releasePointer(element, pointerId);
    if (canceled) return;
    const distance = Math.hypot(last.x - from.x, last.y - from.y);
    const speed = distance / Math.max(1, lastAt - began);
    if (distance >= SWIPE_DISTANCE || (speed >= FLICK_SPEED && distance >= FLICK_DISTANCE))
      options.onDismiss();
  };

  /**
   * The stack's look: the newest in front, those behind it smaller. Not fainter: what shows of a
   * toast behind is text, read at full contrast.
   */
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
      opacity: 1,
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
          // An error or a warning interrupts; any other toast is announced when the reader is free.
          // A polite one is a status, said through the toaster's announcer: added already holding
          // its words, it would not be read as a live region itself (and is not one, so that it
          // is not read twice where it would be).
          ...(live(options.urgent ?? false)
            ? { role: "alert" }
            : { role: "status", "aria-live": "off" }),
          "data-duration": live(options.duration ?? 0) || undefined,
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
          // Focus anywhere in it: its action and close buttons are where focus goes.
          focusin: () => {
            focused = true;
            settle();
          },
          focusout: (event) => {
            if (holdsFocus(event.currentTarget, (event as WeiUIEvent & EventFields).relatedTarget))
              return;
            focused = false;
            settle();
          },
          pointerdown: (event) => {
            // Shown over a drawer, it may be in it: its press is not the drawer's.
            takePointer(event);
            if (swipe || options.reducedMotion?.()) return;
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
              captured: false,
            };
          },
          pointermove: (event) => {
            const point = pointOf(event);
            const { pointerId } = event as WeiUIEvent & EventFields;
            if (swipe === null || swipe.pointerId !== pointerId || point === undefined) return;
            swipe.last = point;
            swipe.lastAt = timeOf(event);
            if (
              !swipe.captured &&
              Math.hypot(point.x - swipe.start.x, point.y - swipe.start.y) >= DRAG_START_DISTANCE
            ) {
              swipe.captured = true;
              capturePointer(event);
            }
            patch({ offset: { x: point.x - swipe.start.x, y: point.y - swipe.start.y } });
          },
          pointerup: (event: WeiUIEvent) => endSwipe(event),
          lostpointercapture: (event: WeiUIEvent) => {
            if (lostPointer(event)) endSwipe(event, true);
          },
          pointercancel: (event: WeiUIEvent) => endSwipe(event, true),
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
        "aria-label": text.strings().close,
      },
      listeners: { click: () => options.onDismiss() },
    }),
  };
}
