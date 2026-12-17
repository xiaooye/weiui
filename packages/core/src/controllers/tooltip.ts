import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import type { DisclosureState } from "./disclosure";
import { baseController, type Controller, type Live, live } from "./shared";

/**
 * Runs a callback after a delay, and returns a function that calls it off. The page's own timers
 * by default; a runtime or a test may bring its own.
 */
export type TooltipScheduler = (callback: () => void, ms: number) => () => void;

export interface TooltipState extends DisclosureState {}
export interface TooltipOptions {
  id: string;
  /** Milliseconds between the ask to open (hover, focus) and the opening. @default 0 */
  delay?: Live<number>;
  /** Milliseconds between the ask to close (leave, blur) and the closing. @default 0 */
  closeDelay?: Live<number>;
  onOpenChange?: (open: boolean) => void;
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
  /** Asks to open: after `delay`, and calls off a close that was waiting. */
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

/** The page's timers, looked up when they are needed: never at import, and a faked clock counts. */
const pageTimers: TooltipScheduler = (callback, ms) => {
  const timer = setTimeout(callback, ms);
  return () => clearTimeout(timer);
};

/**
 * Space-separated ID lists joined into one, in order, each ID once. Nothing to name gives
 * `undefined`, so no empty attribute is written.
 */
function joinIds(...lists: readonly (string | undefined)[]): string | undefined {
  const ids = new Set(lists.flatMap((list) => list?.split(/\s+/) ?? []));
  ids.delete("");
  return ids.size > 0 ? [...ids].join(" ") : undefined;
}

export function createTooltipController(options: TooltipOptions): TooltipController {
  const ids = createIds("tooltip", options.id);
  const store = createStore<TooltipState>({ open: false });
  const schedule = options.scheduler ?? pageTimers;
  /** The opening or closing that waits out its delay, and which one it is. */
  let pending: { open: boolean; cancel: () => void } | undefined;
  const cancelPending = () => {
    pending?.cancel();
    pending = undefined;
  };
  const isOpen = () => store.getState().open;
  const syncOpen = (open: boolean) => {
    if (store.getState().open !== open) store.setState({ open });
  };
  const setOpen = (open: boolean) => {
    if (isOpen() === open) return;
    syncOpen(open);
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
  const open = () => ask(true, live(options.delay ?? 0));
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
