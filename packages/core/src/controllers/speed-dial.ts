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
import {
  type LocalizedOptions,
  localizedStrings,
  type SpeedDialStrings,
  speedDialStrings,
} from "../i18n";
import { createIds } from "../ids";
import type { FloatingSide } from "../positioning";
import { createDisclosureController, type DisclosureState } from "./disclosure";
import {
  type Controller,
  focusPressed,
  keyIs,
  type Live,
  live,
  ownerPrevented,
  pageTimers,
  prevent,
} from "./shared";
import type { TooltipScheduler } from "./tooltip";

/** The side the actions fly out to. */
export type SpeedDialDirection = "up" | "down" | "left" | "right";
/** What opens the dial: a click on its trigger, or the pointer resting on it. */
export type SpeedDialTriggerMode = "click" | "hover";

export interface SpeedDialState extends DisclosureState {}
export interface SpeedDialOptions extends LocalizedOptions<SpeedDialStrings> {
  id: string;
  defaultOpen?: boolean;
  /**
   * The owner's value, for an owner that holds the state itself. While this returns a value, the
   * controller shows exactly that and changes nothing on its own: opening and closing only report
   * what they ask for, through `onOpenChange`. `getState()` stays the controller's own state.
   */
  open?: () => boolean | undefined;
  onOpenChange?: (open: boolean) => void;
  /**
   * The accessible name of the dial and of its menu of actions. @default the strings table's
   * `speedDial.label`
   */
  label?: Live<string | undefined>;
  /** @remarks Direction in which the action menu extends from the trigger.  @default "up" */
  direction?: Live<SpeedDialDirection>;
  /** @remarks Whether clicks or pointer hovering open the action menu.  @default "click" */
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
  /**
   * A press outside the dial, as the runtime detects it (it alone can tell). `onInteractOutside`
   * is asked first; unless it prevents `event`, the dial closes.
   */
  interactOutside(event?: WeiUIEvent, onInteractOutside?: (event: WeiUIEvent) => void): void;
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

/** The side of its trigger a dial's menu opens on: the one its actions fly out to. */
export function speedDialMenuSide(direction: SpeedDialDirection): FloatingSide {
  return direction === "up" ? "top" : direction === "down" ? "bottom" : direction;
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
  const text = localizedStrings(speedDialStrings, options);
  const label = () => live(options.label) || text.strings().label;
  const opensOnHover = () => live(options.trigger ?? "click") === "hover";
  const isOpen = base.isOpen;
  /** The hover close that waits out its grace period. */
  let pendingClose: (() => void) | undefined;
  /**
   * Where focus enters the menu once it shows, when the keyboard opened the dial: the first action,
   * or the last (ArrowUp, as a menu button has it); `undefined` when it is not to enter.
   */
  let enterMenu: "first" | "last" | undefined;
  const cancelPending = () => {
    pendingClose?.();
    pendingClose = undefined;
  };
  /** The action that holds the menu's one tab stop. */
  let active = 0;
  const setOpen = (open: boolean) => {
    cancelPending();
    if (!open) {
      enterMenu = undefined;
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
    interactOutside: (event = {}, onInteractOutside) => {
      if (!isOpen() || ownerPrevented(event, onInteractOutside)) return;
      setOpen(false);
    },
    cancelPending,
    menuShown: (menu) => {
      if (enterMenu === undefined) return;
      const actions = actionsFrom(menu);
      const target = enterMenu === "last" ? actions[actions.length - 1] : actions[0];
      enterMenu = undefined;
      target?.focus();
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
        "aria-label": isOpen() ? text.strings().close : text.strings().open,
        // The open trigger turns into a close button: the stylesheet rotates its icon.
        "data-open": isOpen() ? "" : undefined,
      },
      listeners: {
        // A dial that opens on hover is open while the pointer is on it: a click changes nothing.
        click: (event) => {
          if (opensOnHover()) return;
          // The open menu is the keyboard's from its trigger: the arrows enter it, Escape closes it.
          focusPressed(event);
          setOpen(!isOpen());
        },
        keydown: (event) => {
          if (keyIs(event, "Enter", " ", "ArrowDown", "ArrowUp")) {
            // Also keeps Enter and Space from clicking the trigger, which would close it again.
            prevent(event);
            const last = keyIs(event, "ArrowUp");
            if (isOpen()) {
              const actions = actionsFrom(event.currentTarget);
              (last ? actions[actions.length - 1] : actions[0])?.focus();
              return;
            }
            enterMenu = last ? "last" : "first";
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
