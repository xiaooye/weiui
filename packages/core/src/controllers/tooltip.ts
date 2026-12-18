import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import type { DisclosureState } from "./disclosure";
import {
  baseController,
  type Controller,
  joinIds,
  type Live,
  live,
  pageTimers,
  type Scheduler,
} from "./shared";

/**
 * Runs a callback after a delay, and returns a function that calls it off. The page's own timers
 * by default; a runtime or a test may bring its own.
 */
export type TooltipScheduler = Scheduler;

/**
 * What tooltips that share a group know of each other: once one has shown, the next opens without
 * its delay for as long as one is open, and for `skipDelayDuration` after the last one closed.
 */
export interface TooltipGroup {
  /** A tooltip of the group opened. */
  opened(): void;
  /** A tooltip of the group closed. */
  closed(): void;
  /** Whether a tooltip asking to open now does so without waiting. */
  skipsDelay(): boolean;
  /**
   * The open delay of a tooltip of the group that gives none of its own, if the group sets one
   * (added 2026-12-17).
   */
  openDelay?(): number | undefined;
}
export interface TooltipGroupOptions {
  /** Milliseconds after the last tooltip closed in which the next opens at once. @default 300 */
  skipDelayDuration?: Live<number>;
  /**
   * Milliseconds a tooltip of the group waits before it opens, where it gives no delay of its own
   * (added 2026-12-17). Absent: such a tooltip opens at once.
   */
  openDelay?: Live<number | undefined>;
  /** The time, in milliseconds. @default the page's `Date.now` */
  now?: () => number;
}
export function createTooltipGroup(options: TooltipGroupOptions = {}): TooltipGroup {
  const now = options.now ?? (() => Date.now());
  let openCount = 0;
  let closedAt = Number.NEGATIVE_INFINITY;
  return {
    opened: () => {
      openCount += 1;
    },
    closed: () => {
      openCount = Math.max(0, openCount - 1);
      closedAt = now();
    },
    skipsDelay: () =>
      openCount > 0 || now() - closedAt < Math.max(0, live(options.skipDelayDuration ?? 300)),
    openDelay: () => live(options.openDelay),
  };
}

/** How many of the group's tooltips show now. */
export interface TooltipGroupState {
  showing: number;
}
export interface TooltipGroupControllerOptions {
  /** Milliseconds a tooltip of the group waits before it opens, where it gives no delay of its own. @default 700 */
  openDelay?: Live<number>;
  /** Milliseconds after the last tooltip closed in which the next opens at once. @default 300 */
  skipDelayDuration?: Live<number>;
  /** The time, in milliseconds. @default the page's `Date.now` */
  now?: () => number;
}
/**
 * Tooltips that share an open delay and a warm-up (added 2026-12-17): a runtime's tooltip
 * provider holds one, and every tooltip under it is given it as its `group`. Once one has shown,
 * the next opens without its delay for as long as one is open, and for `skipDelayDuration` after
 * the last one closed.
 */
export interface TooltipGroupController
  extends Controller<TooltipGroupState>,
    Required<TooltipGroup> {}

export function createTooltipGroupController(
  options: TooltipGroupControllerOptions = {},
): TooltipGroupController {
  const store = createStore<TooltipGroupState>({ showing: 0 });
  const group = createTooltipGroup({
    skipDelayDuration: () => live(options.skipDelayDuration ?? 300),
    openDelay: () => live(options.openDelay ?? 700),
    ...(options.now === undefined ? {} : { now: options.now }),
  });
  return {
    ...baseController(store),
    opened: () => {
      group.opened();
      store.setState({ showing: store.getState().showing + 1 });
    },
    closed: () => {
      group.closed();
      store.setState({ showing: Math.max(0, store.getState().showing - 1) });
    },
    skipsDelay: () => group.skipsDelay(),
    openDelay: () => live(options.openDelay ?? 700),
  };
}

export interface TooltipState extends DisclosureState {}
export interface TooltipOptions {
  id: string;
  /**
   * Milliseconds between the ask to open (hover, focus) and the opening. While it is nothing, the
   * group's (`group.openDelay()`), else none. @default 0
   */
  openDelay?: Live<number | undefined>;
  /** Milliseconds between the ask to close (leave, blur) and the closing. @default 0 */
  closeDelay?: Live<number>;
  /**
   * The owner's open state, for an owner that holds it (added 2026-12-17). While this returns a
   * value, the tooltip shows exactly that: an ask to open or close only reports the state it asks
   * for, through `onOpenChange`, once its delay is waited out.
   */
  open?: () => boolean | undefined;
  /** Whether it starts open, while no owner holds its state. @default false */
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The group of tooltips it belongs to: while one shows, or just after, the opening needs no delay. */
  group?: TooltipGroup;
  /** How the delays are waited out. @default the page's `setTimeout` */
  scheduler?: TooltipScheduler;
}
/** What the trigger's owner says about one rendering of it. */
export interface TooltipTriggerOptions {
  /**
   * The IDs that describe the trigger besides the tooltip, space-separated: the tooltip's own is
   * added to them while it shows, and they are kept while it does not.
   */
  describedBy?: string;
}
export interface TooltipController extends Controller<TooltipState> {
  /** Asks to open: after `openDelay`, and calls off a close that was waiting. */
  open(): void;
  /** Asks to close: after `closeDelay`, and calls off an opening that was waiting. */
  close(): void;
  /** Closes at once, and calls off whatever was waiting: Escape's doing. */
  dismiss(): void;
  /** Calls off a waiting opening or closing, as for a runtime about to unmount the tooltip. */
  cancelPending(): void;
  syncOpen(open: boolean): void;
  isOpen(): boolean;
  /**
   * A key pressed anywhere on the page while the tooltip shows, as the runtime reports it (it
   * alone can listen to the whole page). Escape hides the tooltip at once, wherever focus is.
   */
  documentKeyDown(event: WeiUIEvent): void;
  getRootProps(): WeiDOMProps;
  getTriggerProps(trigger?: TooltipTriggerOptions): WeiDOMProps;
  getContentProps(): WeiDOMProps;
  getArrowProps(): WeiDOMProps;
}

export function createTooltipController(options: TooltipOptions): TooltipController {
  const ids = createIds("tooltip", options.id);
  const store = createStore<TooltipState>({ open: options.defaultOpen ?? false });
  const schedule = options.scheduler ?? pageTimers;
  /** The opening or closing that waits out its delay, and which one it is. */
  let pending: { open: boolean; cancel: () => void } | undefined;
  const cancelPending = () => {
    pending?.cancel();
    pending = undefined;
  };
  const ownsOpen = () => options.open?.() !== undefined;
  const isOpen = () => options.open?.() ?? store.getState().open;
  const syncOpen = (open: boolean) => {
    if (store.getState().open === open) return;
    store.setState({ open });
    if (open) options.group?.opened();
    else options.group?.closed();
  };
  const setOpen = (open: boolean) => {
    if (isOpen() === open) return;
    // What the owner holds stays as the owner has it; the group still hears of the change.
    if (ownsOpen()) {
      if (open) options.group?.opened();
      else options.group?.closed();
    } else syncOpen(open);
    options.onOpenChange?.(open);
  };
  /** Moves to `open` after `ms`, or at once; a wait already on its way there is not restarted. */
  const ask = (open: boolean, ms: number) => {
    if (pending?.open === open) return;
    cancelPending();
    if (isOpen() === open) return;
    if (ms <= 0) {
      setOpen(open);
      return;
    }
    const cancel = schedule(() => {
      pending = undefined;
      setOpen(open);
    }, ms);
    pending = { open, cancel };
  };
  const open = () =>
    ask(
      true,
      options.group?.skipsDelay()
        ? 0
        : (live(options.openDelay) ?? options.group?.openDelay?.() ?? 0),
    );
  const close = () => ask(false, live(options.closeDelay ?? 0));
  const dismiss = () => {
    cancelPending();
    setOpen(false);
  };
  const state = () => (isOpen() ? "open" : "closed");
  return {
    ...baseController(store),
    open,
    close,
    dismiss,
    cancelPending,
    syncOpen,
    isOpen,
    documentKeyDown: (event) => {
      if (event.key === "Escape") dismiss();
    },
    getRootProps: () => ({
      attributes: semanticPart("tooltip", "root", { state: state() }),
    }),
    getTriggerProps: (trigger = {}) => ({
      attributes: {
        ...semanticPart("tooltip", "trigger", { state: state() }),
        "aria-describedby": joinIds(
          trigger.describedBy,
          isOpen() ? ids.part("content") : undefined,
        ),
      },
      listeners: {
        pointerenter: open,
        pointerleave: close,
        focus: open,
        blur: close,
        keydown: (event) => {
          if (event.key === "Escape") dismiss();
        },
      },
    }),
    getContentProps: () => ({
      attributes: {
        ...semanticPart("tooltip", "content", { state: state() }),
        id: ids.part("content"),
        role: "tooltip",
        hidden: !isOpen(),
      },
    }),
    getArrowProps: () => ({
      // A pointer drawn at the trigger: nothing in it to read.
      attributes: { ...semanticPart("tooltip", "arrow"), "aria-hidden": true },
    }),
  };
}
