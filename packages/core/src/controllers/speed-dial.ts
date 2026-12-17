import {
  isPartElement,
  ownParts,
  type PartElement,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import { nextFocusIndex } from "../focus";
import { createIds } from "../ids";
import { createDisclosureController, type DisclosureState } from "./disclosure";
import { type Controller, keyIs, type Live, live, pageTimers, prevent } from "./shared";
import type { TooltipScheduler } from "./tooltip";

/** The side the actions fly out to. */
export type SpeedDialDirection = "up" | "down" | "left" | "right";
/** What opens the dial: a click on its trigger, or the pointer resting on it. */
export type SpeedDialTriggerMode = "click" | "hover";

export interface SpeedDialState extends DisclosureState {}
export interface SpeedDialOptions {
  id: string;
  defaultOpen?: boolean;
  /**
   * The owner's value, for an owner that holds the state itself. While this returns a value, the
   * controller shows exactly that and changes nothing on its own: opening and closing only report
   * what they ask for, through `onOpenChange`. `getState()` stays the controller's own state.
   */
  open?: () => boolean | undefined;
  onOpenChange?: (open: boolean) => void;
  /** The accessible name of the dial and of its menu of actions. @default "Speed dial" */
  label?: Live<string>;
  /** @default "up" */
  direction?: Live<SpeedDialDirection>;
  /** @default "click" */
  trigger?: Live<SpeedDialTriggerMode>;
  /**
   * Milliseconds the dial stays open after the pointer leaves it, when it opens on hover: a grace
   * period for a pointer that strays and comes back. @default 200
   */
  closeDelay?: Live<number>;
  /** How the close delay is waited out. @default the page's `setTimeout` */
  scheduler?: TooltipScheduler;
}
export interface SpeedDialController extends Controller<SpeedDialState> {
  open(): void;
  close(): void;
  toggle(): void;
  syncOpen(open: boolean): void;
  /** Whether the dial is open: the owner's value, when it holds one. */
  isOpen(): boolean;
  /** A press outside the dial, as the runtime detects it (it alone can tell): it closes. */
  interactOutside(event?: WeiUIEvent): void;
  /** Calls off a waiting close, as for a runtime about to unmount the dial. */
  cancelPending(): void;
  /**
   * The runtime's report that the menu is on the page, once each time the dial opens. When the
   * keyboard opened the dial, focus goes on to its first action.
   */
  menuShown(menu: unknown): void;
  getRootProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  /** The menu of actions; a runtime may render it only while the dial is open. */
  getMenuProps(): WeiDOMProps;
  /** One action of the menu: `index` is its place in the menu, `label` its accessible name. */
  getActionProps(index: number, label: string): WeiDOMProps;
}

const COMPONENT = "speed-dial";

/** The dial `element` is part of, found from inside it while an event is handled. */
function rootOf(element: unknown): PartElement | undefined {
  if (!isPartElement(element)) return undefined;
  const root = element.closest(partSelector(COMPONENT, "root"));
  return isPartElement(root) ? root : undefined;
}

/** The dial's actions, in order, as found from any element inside it. */
function actionsFrom(element: unknown): PartElement[] {
  const root = rootOf(element);
  return root ? ownParts(root, COMPONENT, "action") : [];
}

/**
 * Gives the one action `active` the tab stop and takes it from the others, on the page itself:
 * the focus moves on without a render in between.
 */
function rove(actions: readonly PartElement[], active: number): void {
  actions.forEach((action, index) => {
    const element = action as { setAttribute?: (name: string, value: string) => void };
    element.setAttribute?.("tabindex", index === active ? "0" : "-1");
  });
}

function focusTrigger(from: unknown): void {
  const root = rootOf(from);
  if (root) ownParts(root, COMPONENT, "trigger")[0]?.focus();
}

/** Where a key sends focus among `count` actions, or `undefined` for a key that is not ours. */
function actionIndex(event: WeiUIEvent, current: number, count: number): number | undefined {
  if (keyIs(event, "ArrowDown")) return nextFocusIndex(current, count, 1);
  if (keyIs(event, "ArrowUp")) return nextFocusIndex(current, count, -1);
  if (keyIs(event, "Home")) return 0;
  if (keyIs(event, "End")) return count - 1;
  return undefined;
}

export function createSpeedDialController(options: SpeedDialOptions): SpeedDialController {
  const ids = createIds(COMPONENT, options.id);
  // The open state, and who holds it; the dial's parts are its own.
  const base = createDisclosureController({
    id: options.id,
    component: COMPONENT,
    defaultOpen: options.defaultOpen,
    open: options.open,
    onOpenChange: options.onOpenChange,
  });
  const schedule = options.scheduler ?? pageTimers;
  const label = () => live(options.label ?? "Speed dial");
  const opensOnHover = () => live(options.trigger ?? "click") === "hover";
  const isOpen = base.isOpen;
  /** The hover close that waits out its grace period. */
  let pendingClose: (() => void) | undefined;
  /** Whether the keyboard opened the dial, so that focus is to enter the menu once it shows. */
  let enterMenu = false;
  const cancelPending = () => {
    pendingClose?.();
    pendingClose = undefined;
  };
  /** The action that holds the menu's one tab stop. */
  let active = 0;
  const setOpen = (open: boolean) => {
    cancelPending();
    if (!open) {
      enterMenu = false;
      active = 0;
    }
    base.setOpen(open);
  };
  const state = () => (isOpen() ? "open" : "closed");
  return {
    getState: base.getState,
    subscribe: base.subscribe,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!isOpen()),
    syncOpen: base.syncOpen,
    isOpen,
    interactOutside: () => {
      if (isOpen()) setOpen(false);
    },
    cancelPending,
    menuShown: (menu) => {
      if (!enterMenu) return;
      enterMenu = false;
      actionsFrom(menu)[0]?.focus();
    },
    getRootProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "root", { state: state() }),
        id: ids.root,
        role: "group",
        "aria-label": label(),
        "data-direction": live(options.direction ?? "up"),
        "data-trigger": live(options.trigger ?? "click"),
      },
      listeners: {
        pointerenter: () => {
          if (opensOnHover()) setOpen(true);
        },
        pointerleave: () => {
          if (!opensOnHover()) return;
          cancelPending();
          const delay = live(options.closeDelay ?? 200);
          if (delay <= 0) {
            setOpen(false);
            return;
          }
          pendingClose = schedule(() => {
            pendingClose = undefined;
            setOpen(false);
          }, delay);
        },
      },
    }),
    getTriggerProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "trigger", { state: state() }),
        id: ids.part("trigger"),
        type: "button",
        "aria-haspopup": "menu",
        "aria-expanded": isOpen(),
        // Named only while open: a closed menu need not be on the page at all.
        "aria-controls": isOpen() ? ids.part("menu") : undefined,
        "aria-label": isOpen() ? "Close actions" : "Open actions",
        // The open trigger turns into a close button: the stylesheet rotates its icon.
        "data-open": isOpen() ? "" : undefined,
      },
      listeners: {
        // A dial that opens on hover is open while the pointer is on it: a click changes nothing.
        click: () => {
          if (!opensOnHover()) setOpen(!isOpen());
        },
        keydown: (event) => {
          if (keyIs(event, "Enter", " ", "ArrowDown", "ArrowUp")) {
            // Also keeps Enter and Space from clicking the trigger, which would close it again.
            prevent(event);
            if (isOpen()) {
              actionsFrom(event.currentTarget)[0]?.focus();
              return;
            }
            enterMenu = true;
            setOpen(true);
          } else if (keyIs(event, "Escape") && isOpen()) {
            prevent(event);
            setOpen(false);
          }
        },
      },
    }),
    getMenuProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "menu", { state: state() }),
        id: ids.part("menu"),
        role: "menu",
        "aria-label": label(),
        hidden: !isOpen(),
      },
    }),
    getActionProps: (index, actionLabel) => ({
      attributes: {
        ...semanticPart(COMPONENT, "action"),
        id: ids.part("action", index),
        type: "button",
        role: "menuitem",
        "aria-label": actionLabel,
        // Roving: the menu is one tab stop, and the arrows move between its actions.
        tabindex: index === active ? 0 : -1,
        "data-tooltip": actionLabel,
        "data-index": index,
      },
      // The stylesheet staggers the actions' entrance by their place.
      style: { "--wui-speed-dial-index": index },
      listeners: {
        focus: (event) => {
          active = index;
          rove(actionsFrom(event.currentTarget), index);
        },
        // The action has done its work: the dial closes, and focus goes back to its trigger.
        click: (event) => {
          setOpen(false);
          focusTrigger(event.currentTarget);
        },
        keydown: (event) => {
          if (keyIs(event, "Escape")) {
            prevent(event);
            setOpen(false);
            focusTrigger(event.currentTarget);
            return;
          }
          const action = event.currentTarget;
          const actions = actionsFrom(action);
          const current = isPartElement(action) ? actions.indexOf(action) : -1;
          const next = actionIndex(event, current, actions.length);
          if (next === undefined) return;
          // Taken even when focus stays put, a lone action: the arrows would scroll the page.
          prevent(event);
          actions[next]?.focus();
        },
      },
    }),
  };
}
