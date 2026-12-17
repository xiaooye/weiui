import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import { baseController, type Controller, prevent } from "./shared";

export interface DisclosureState {
  open: boolean;
}
/**
 * How closed content is kept out of reach. `"hidden"` sets the `hidden` attribute: it needs no
 * stylesheet, and cannot animate. `"inert"` leaves the content rendered and `inert`, for a
 * stylesheet that hides it from `data-state` and so can animate it. `"unmounted"` is for a runtime
 * that does not render closed content at all (save for an exit animation): the content carries
 * neither attribute, and the trigger names it in `aria-controls` only while it is open, so that
 * it never points at an element that is not there.
 */
export type DisclosureClosedContent = "hidden" | "inert" | "unmounted";
export interface DisclosureOptions {
  id: string;
  component: string;
  defaultOpen?: boolean;
  /**
   * The owner's value, for an owner that holds the state itself. While this returns a value, the
   * controller shows exactly that and changes nothing on its own: opening and closing only report
   * what they ask for, through `onOpenChange`. `getState()` stays the controller's own state.
   */
  open?: () => boolean | undefined;
  onOpenChange?: (open: boolean) => void;
  /** See `DisclosureClosedContent`. @default "hidden" */
  closedContent?: DisclosureClosedContent;
  /**
   * Leave alone an Escape that something inside the content has already handled — its default is
   * prevented: a nested dialog that closed on it, an open listbox — instead of closing as well.
   * Off by default, where the content closes on every Escape that reaches it.
   */
  ignoreHandledEscape?: boolean;
}
/** What the content's owner says about one rendering of it. */
export interface DisclosureContentOptions {
  /**
   * Asked before an Escape closes the content, with the key event. Calling `preventDefault()` on
   * it keeps the content open.
   */
  onEscapeKeyDown?: (event: WeiUIEvent) => void;
}
export interface DisclosureController extends Controller<DisclosureState> {
  open(): void;
  close(): void;
  toggle(): void;
  setOpen(open: boolean): void;
  syncOpen(open: boolean): void;
  /** Whether the content is open: the owner's value, when it holds one. */
  isOpen(): boolean;
  /**
   * A press outside the open content, as the runtime detects it (it alone can tell what is
   * outside). `onInteractOutside` is asked first; unless it prevents `event`, the content closes.
   */
  interactOutside(event?: WeiUIEvent, onInteractOutside?: (event: WeiUIEvent) => void): void;
  getRootProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  getContentProps(options?: DisclosureContentOptions): WeiDOMProps;
}

/**
 * Asks the owner about `event` before acting on it: whether the owner prevented it. An event that
 * was prevented before it was asked about tells nothing about the owner, so it does not count.
 */
function ownerPrevented(
  event: WeiUIEvent,
  ask: ((event: WeiUIEvent) => void) | undefined,
): boolean {
  if (ask === undefined) return false;
  const before = event.defaultPrevented === true;
  ask(event);
  return !before && event.defaultPrevented === true;
}

export function createDisclosureController(options: DisclosureOptions): DisclosureController {
  const ids = createIds(options.component, options.id);
  const store = createStore<DisclosureState>({ open: options.defaultOpen ?? false });
  const closedContent = options.closedContent ?? "hidden";
  const isOpen = () => options.open?.() ?? store.getState().open;
  const syncOpen = (open: boolean) => {
    if (store.getState().open !== open) store.setState({ open });
  };
  const setOpen = (open: boolean) => {
    const held = options.open?.();
    if ((held ?? store.getState().open) === open) return;
    if (held === undefined) syncOpen(open);
    options.onOpenChange?.(open);
  };
  const state = () => (isOpen() ? "open" : "closed");
  const concealment = () => {
    if (closedContent === "unmounted") return {};
    return closedContent === "inert" ? { inert: !isOpen() } : { hidden: !isOpen() };
  };
  return {
    ...baseController(store),
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!isOpen()),
    setOpen,
    syncOpen,
    isOpen,
    interactOutside: (event = {}, onInteractOutside) => {
      if (!isOpen() || ownerPrevented(event, onInteractOutside)) return;
      setOpen(false);
    },
    getRootProps: () => ({
      attributes: semanticPart(options.component, "root", { state: state() }),
    }),
    getTriggerProps: () => ({
      attributes: {
        ...semanticPart(options.component, "trigger", { state: state() }),
        id: ids.part("trigger"),
        "aria-expanded": isOpen(),
        "aria-controls":
          closedContent === "unmounted" && !isOpen() ? undefined : ids.part("content"),
      },
      listeners: { click: () => setOpen(!isOpen()) },
    }),
    getContentProps: (content = {}) => ({
      attributes: {
        ...semanticPart(options.component, "content", { state: state() }),
        id: ids.part("content"),
        ...concealment(),
      },
      listeners: {
        keydown: (event) => {
          if (event.key !== "Escape") return;
          if (options.ignoreHandledEscape && event.defaultPrevented === true) return;
          if (ownerPrevented(event, content.onEscapeKeyDown)) return;
          prevent(event);
          setOpen(false);
        },
      },
    }),
  };
}
