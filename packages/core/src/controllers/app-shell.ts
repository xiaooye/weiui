/*
 * The shell of an application: its navigation, the row at the top, the places of a page, its
 * content, the panes that open beside or over it, and the player. The consumer writes each part
 * once; the window decides where it stands. No part is taken off the page for another layout, so
 * what it holds keeps its state, its focus and its place.
 *
 * Every size comes from `app-shell-layout.ts`. What changes with each pixel (the width of a pane)
 * and what a scroll does to the dock are written on the elements at once: only another layout, a
 * step of a width and a part that comes or goes render the parts again. Everything that reads the
 * page is called from a runtime's effect or event.
 */
import {
  APP_SHELL_BREAKPOINTS,
  APP_SHELL_WIDTH_STEPS,
  type AppShellBreakpoints,
  type AppShellFrame,
  type AppShellIndexForm,
  type AppShellLayout,
  type AppShellPaneKind,
  type AppShellWidths,
  appShellBeside,
  appShellFrame,
  appShellIndexForm,
  appShellLayout,
  appShellPaneWidth,
  widthStep,
} from "../app-shell-layout";
import {
  isExternalHref,
  partSelector,
  readDirection,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import { readEnvironment, readKeyboardInset, subscribeEnvironment } from "../environment";
import {
  type AppShellStrings,
  appShellStrings,
  type LocalizedOptions,
  localizedStrings,
} from "../i18n";
import { createIds } from "../ids";
import { listen } from "../listen";
import { allowsMotion } from "../motion-preference";
import { focusableElements, openOverlays } from "../overlay";
import { pulledAway, watchPull } from "../press";
import { createStore } from "../store";
import { watchToastHost } from "../toast-host";
import { keepShell, lanesIn, movedBy } from "./app-shell-around";
import {
  asksForNewTab,
  baseController,
  type Controller,
  clamp,
  isShortcut,
  type Live,
  live,
  prevent,
  updateStore,
} from "./shared";

export type {
  AppShellBreakpoints,
  AppShellIndexForm,
  AppShellLayout,
  AppShellPaneKind,
  AppShellWidths,
} from "../app-shell-layout";
export { appShellAround, movedBy } from "./app-shell-around";

export interface AppShellState {
  /** Which of its layouts it has: `desk` until it has been on the page. */
  layout: AppShellLayout;
  /** Whether the navigation, the row at the top and the dock are put away (`solo`). */
  solo: boolean;
  /** Whether the pointer is a finger. */
  touch: boolean;
  /** The widths of the window, the content and the top pane, each as the furthest step passed. */
  width: Readonly<AppShellWidths>;
  /** Whether it has a navigation, a row at the top and a dock: all three until it has been on the page. */
  nav: boolean;
  bar: boolean;
  dock: boolean;
  /** How the places of the page are drawn, while it has any. */
  index: AppShellIndexForm | undefined;
  /** Whether they do not fit their row. */
  indexOverflows: boolean;
  /** Whether there is something to play. */
  player: boolean;
  /** Whether a phone's navigation has given way to the actions of what is open. */
  actions: boolean;
  /** The pane that is open, and the second one over it. */
  pane: AppShellPaneKind | undefined;
  over: AppShellPaneKind | undefined;
  /**
   * What a pane has taken the place of: all of the page, or its content alone, beside the column
   * of its places.
   */
  covered: "all" | "content" | undefined;
  /** The level of the pane that did, the upper one of two; 0 without one. */
  cover: 0 | 1 | 2;
  /** The ID of the content that shows. */
  main: string | undefined;
  /** The values of the navigation's items that its height has no room for. */
  folded: readonly string[];
}

export interface AppShellOptions extends LocalizedOptions<AppShellStrings> {
  id: string;
  /**
   * Puts the navigation, the row at the top and the dock away, for a video, a game, a book: a
   * `full` pane has the whole window then.
   */
  solo?: Live<boolean>;
  /** Where one layout ends and the next begins, in pixels; those not given keep their default. */
  breakpoints?: Live<Partial<AppShellBreakpoints> | undefined>;
  /** The widths, in pixels, at which `width` changes for those who read it: at no other. */
  widthSteps?: Live<Partial<AppShellWidths<readonly number[]>> | undefined>;
  /** How far past its line, in pixels, a layout with more room is taken. @default 24 */
  hysteresis?: Live<number>;
  /**
   * How far, in pixels, the content of a phone is scrolled down before its dock steps aside, and up
   * before it is back: 56 and 14.
   */
  hideOnScroll?: Live<{ down?: number; up?: number } | undefined>;
  /** Whether an on-screen keyboard covers the end of the shell, or the shell ends above it. @default "cover" */
  keyboard?: Live<"cover" | "avoid">;
  /** The words of the link to the content, the first stop of the Tab key. Default: "Skip to content". */
  skipLabel?: Live<string | undefined>;
  /** Called with the layout as it becomes another one. */
  onLayoutChange?: (layout: AppShellLayout) => void;
}

/** What a shell tells what is inside it. */
export interface AppShellFacts {
  readonly layout: AppShellLayout;
  /** Whether the pointer is a finger. */
  readonly touch: boolean;
  /** The widths of the window, the content and the top pane: the furthest step each has come to. */
  readonly width: Readonly<AppShellWidths>;
  readonly solo: boolean;
  /** The values of the navigation's items it has no room for, to show elsewhere. */
  readonly folded: readonly string[];
  /** Whether the dock of a phone has stepped aside. */
  readonly dockHidden: boolean;
  /** How the places of the page are drawn, while it has any. */
  readonly index: AppShellIndexForm | undefined;
  /** What a pane has taken the place of: all of the page, or its content alone. */
  readonly covered: AppShellState["covered"];
  /** The level of the pane that did, 0 without one: what it is called belongs into the bar. */
  readonly cover: AppShellState["cover"];
}

/** How a finger pulls a phone's player up. */
export interface AppShellDockPull {
  /**
   * `move` as the finger goes, `release` as it lets go, `cancel` where nothing comes of it: a
   * second finger, a scroll the browser has taken.
   */
  state: "move" | "release" | "cancel";
  /** How near letting go is to opening all of it, from 0 to 1. Let go at 1, it opens (`onExpand`). */
  progress: number;
  /** How far up the finger has come, in pixels, for what goes with it. */
  distance: number;
}

/** A pane as its consumer wrote it. */
export interface AppShellPaneOptions {
  /** What it is for, which decides where it stands and how wide it is. */
  kind: AppShellPaneKind;
  /** 2 for the one that opens over another. */
  level: 1 | 2;
  /** Its name for a screen reader. */
  label?: string;
}
/** An item of the navigation, or a place of the page. */
export interface AppShellItemOptions {
  /** What tells it from the others: its name, unless its consumer gave it one of its own. */
  value?: string;
  /** Whether it is where the reader is. */
  current?: boolean;
  /** Where it leads: it is a link then, which opens in a new tab if that is off the site. */
  href?: string;
  /** Called when it is chosen, in place of following its link here. */
  onSelect?: () => void;
}
/** What is said at the edge of the dock (`AppShellNotice`), as far as the shell knows it. */
export interface AppShellNoticePart {
  readonly element: HTMLElement;
  isOpen(): boolean;
  /** What of it F6 goes to, while there is something to press. */
  region(): HTMLElement | undefined;
  /** What floats over the page there, for it to stand above. */
  above(): readonly Element[];
}

export interface AppShellController extends Controller<AppShellState> {
  /** What it tells what is inside it (`useAppShell()`). */
  getFacts(): AppShellFacts;
  /** Calls `listener` as any of it changes; returns what stops it. */
  watchFacts(listener: () => void): () => void;
  /** Brings the dock of a phone back, or with `false` lets it step aside. */
  showDock(shown?: boolean): void;
  /** Whether a pane of this kind has a place in the layout: `stay` only beside a list. */
  hasPane(kind: AppShellPaneKind): boolean;
  /** How the places of a page are drawn now. */
  getIndexForm(presentation?: "auto" | "row"): AppShellIndexForm;
  /** A count as an item shows it: "99+" past 99, nothing for none. */
  getBadge(count: number | undefined): string | undefined;
  getSkipLabel(): string;

  getRootProps(): WeiDOMProps;
  getSkipProps(): WeiDOMProps;
  getNavProps(): WeiDOMProps;
  /** What holds the items that a low window has no room for, the last first. */
  getNavItemsProps(): WeiDOMProps;
  /** What holds the items at its end, which always stay. */
  getNavPinnedProps(): WeiDOMProps;
  getNavItemProps(item?: AppShellItemOptions): WeiDOMProps;
  /** The link or the button in it. */
  getNavLinkProps(item?: AppShellItemOptions): WeiDOMProps;
  getBarProps(): WeiDOMProps;
  getIndexProps(presentation?: "auto" | "row"): WeiDOMProps;
  /** What scrolls: along the row, or down the column. */
  getIndexListProps(): WeiDOMProps;
  /** The button that shows all of a row that does not fit. */
  getIndexExpandProps(label?: string): WeiDOMProps;
  /** What stays at the end of a phone's row. */
  getIndexEndProps(): WeiDOMProps;
  getIndexGroupProps(label?: string): WeiDOMProps;
  getIndexItemProps(item?: AppShellItemOptions): WeiDOMProps;
  /** The button in it. */
  getIndexButtonProps(item?: AppShellItemOptions): WeiDOMProps;
  /** A second button beside that one, in a column alone: what can be done about the place. */
  getIndexActionProps(): WeiDOMProps;
  getMainProps(key: string): WeiDOMProps;
  getPaneProps(pane: AppShellPaneOptions): WeiDOMProps;
  /** The row at its top. */
  getPaneBarProps(): WeiDOMProps;
  getPaneBackProps(onBack?: () => void): WeiDOMProps;
  getPaneBodyProps(): WeiDOMProps;
  getDockProps(player?: boolean): WeiDOMProps;
  /** Where the last pull on a phone's player has come to. */
  getDockPull(): AppShellDockPull;
  getActionsProps(): WeiDOMProps;

  /*
   * For a runtime to call with a part's element once it is on the page, before it is painted. Each
   * gives back the way to take it off again.
   */
  connect(root: HTMLElement | null): () => void;
  /** What of its options decides where everything stands, the same text while it says the same. */
  getRules(): string;
  /** Sees to where everything stands again: `getRules()` says something else. */
  refresh(): void;
  /** Lays it out for a window of this size: `connect` keeps it to the one it is in. */
  resize(window: { width: number; height: number; touch?: boolean }): void;
  placeNav(nav: HTMLElement | null): () => void;
  placeBar(bar: HTMLElement | null): () => void;
  placeIndex(index: HTMLElement | null, presentation?: "auto" | "row"): () => void;
  placeMain(main: HTMLElement | null): () => void;
  placePane(element: HTMLElement | null, pane: AppShellPaneOptions): () => void;
  /**
   * `onExpand` is called as a finger has pulled a phone's player up, `onPull` for each step of its
   * way: `getDockPull()` says where it is.
   */
  placeDock(
    dock: HTMLElement | null,
    player?: boolean,
    onExpand?: () => void,
    onPull?: () => void,
  ): () => void;
  placeActions(actions: HTMLElement | null): () => void;
  /** Keeps a notice at the edge of the dock, in the middle of what is on top. */
  placeNotice(notice: AppShellNoticePart): () => void;
}

const COMPONENT = "app-shell";
/** On the page's own element while a shell stands in it: such a page does not scroll by itself. */
const PAGE = "data-wui-app-shell";
const part = (name: string) => partSelector(COMPONENT, name);
const NOTHING = () => {};

/** The items at the start of the navigation that always stay, however low the window is. */
const NEVER_FOLDED = 2;
/** How much of a place beside the current one stays in view, in pixels: there are more that way. */
const NEIGHBOUR_ROOM = 44;
/**
 * How far up a phone's player is pulled, in pixels, for all of it to show: 48 from
 * where the finger came down, of which the first 8 tell which way it goes.
 */
const EXPAND_PULL = 40;
/** The height of the row at the top of a pane, until it is on the page. */
const PANE_BAR = 60;
/** In pixels, what a notice of a few lines needs over a sheet, and what one of a line covers. */
const NOTICE_ROOM = { over: 160, line: 76 };
const TRAVEL = { down: 56, up: 14 };

/* ── Parts on the page ───────────────────────────────────────────────────────────────────────── */

/** The elements of one part, with what was said of each. */
type Places<Fact> = Map<HTMLElement, Fact>;

const isDrawn = (element: Element) => element.getClientRects().length > 0;
const isShown = (element: Element) => isDrawn(element) && element.closest("[inert]") === null;
const placed = <Fact>(places: Places<Fact>) =>
  [...places].filter(([element]) => element.isConnected);
/** The one that counts, of the pages a runtime keeps while another shows: the last that is drawn. */
const latest = <Fact>(places: Places<Fact>) => {
  const all = placed(places);
  // The only one counts, drawn or not: asking would lay the page out while it changes.
  if (all.length < 2) return all[0];
  return all.filter(([element]) => isDrawn(element)).pop() ?? all.pop();
};

/** Whether a scroll takes `element` out of the way: not one that goes a whole page at a time. */
const scrollsAway = (element: HTMLElement, within: HTMLElement) => {
  const view = element.ownerDocument.defaultView;
  let at: HTMLElement | null = element;
  for (; at !== null; at = at === within ? null : at.parentElement) {
    if (at.scrollHeight <= at.clientHeight + 1) continue;
    const { overflowY, scrollSnapType } = view?.getComputedStyle(at) ?? {};
    if (/auto|scroll/.test(overflowY ?? "") && !scrollSnapType?.includes("mandatory")) return true;
  }
  return false;
};

/**
 * Calls `look` as `box` or something directly in it changes its size, comes or goes. What has no
 * box of its own there (a custom element, a group in a row) stands for what it holds.
 */
function watchBox(box: HTMLElement, look: () => void, nav = false): () => void {
  const view = box.ownerDocument.defaultView;
  if (!nav || typeof view?.ResizeObserver !== "function") look();
  if (typeof view?.ResizeObserver !== "function") return NOTHING;
  const sizes = new view.ResizeObserver(look);
  const watchIn = (around: Element) => {
    children.observe(around, { childList: true });
    for (const each of around.children) {
      // With its padding, which a look may change itself.
      sizes.observe(each, { box: "border-box" });
      if (view.getComputedStyle(each).display === "contents") watchIn(each);
    }
  };
  const watch = () => {
    sizes.disconnect();
    children.disconnect();
    sizes.observe(box, { box: "border-box" });
    if (nav) {
      // Observe the actual items through any display:contents wrappers. The first delivery
      // runs after layout, before paint; a hidden list waits until it has a box.
      children.observe(box, { childList: true, subtree: true });
      for (const item of box.querySelectorAll(":scope > *, [data-value]"))
        sizes.observe(item, { box: "border-box" });
    } else watchIn(box);
  };
  const children = new view.MutationObserver(watch);
  watch();
  return () => {
    sizes.disconnect();
    children.disconnect();
  };
}

/** Says of `box` whether it scrolls as a whole: not when a ScrollArea that fills it does. */
const tellScrolls = (box: HTMLElement) =>
  void box.toggleAttribute("data-scrolls", box.scrollHeight > box.clientHeight + 1);

/** How far a view from `from` to `to` scrolls for `start` to `end` to be in it, and a bit beside. */
function scrollFor(from: number, to: number, start: number, end: number): number {
  const room = clamp((to - from - (end - start)) / 2, 0, NEIGHBOUR_ROOM);
  const before = start - room - from;
  return before < 0 ? before : Math.max(0, end + room - to);
}

/** The part `name` in the element of another. */
const partIn = (element: HTMLElement | null | undefined, name: string) =>
  element?.querySelector<HTMLElement>(part(name)) ?? undefined;
const px = (length: number) => `${length}px`;
/** One that calls each of `releases`. */
const both =
  (...releases: (() => void)[]) =>
  () => {
    for (const release of releases) release();
  };

/** The shell of an application: see the top of this file. */
export function createAppShellController(options: AppShellOptions): AppShellController {
  const ids = createIds(COMPONENT, options.id);
  const text = localizedStrings(appShellStrings, options);
  const isSolo = () => live(options.solo ?? false);

  const navs: Places<true> = new Map();
  const bars: Places<true> = new Map();
  const indexes: Places<"auto" | "row"> = new Map();
  const mains: Places<true> = new Map();
  const panes: Places<AppShellPaneOptions> = new Map();
  const docks: Places<boolean> = new Map();
  const actions: Places<true> = new Map();
  const notices = new Set<AppShellNoticePart>();

  /** The shell's element, while it is on the page. */
  let shell: HTMLElement | undefined;
  /** Its size as last read, whether the pointer is a finger, and the strip a phone keeps under it. */
  let size = { width: 1440, height: 900, touch: false, below: 0 };
  /** How much of its end a keyboard takes (`keyboard="avoid"`). */
  let keyboard = 0;
  /** What was on top when it was last looked at. */
  let shown: { main?: HTMLElement; top?: HTMLElement } = {};
  /** Where focus was as each pane opened, and where it last was in each region. */
  const origins = new WeakMap<HTMLElement, HTMLElement>();
  const visited = new WeakMap<HTMLElement, HTMLElement>();
  /** How far the reader has scrolled each view, how far it has come one way, and its size then. */
  const scrolls = new WeakMap<
    HTMLElement,
    { at: number; travel: number; width: number; height: number }
  >();
  /** How far the content of each page is scrolled. */
  const reached = new WeakMap<HTMLElement, number>();

  const view = () => shell?.ownerDocument.defaultView ?? undefined;
  const frameOf = ({ layout, ...parts }: AppShellState): AppShellFrame =>
    appShellFrame(layout, { ...parts, solo: isSolo() });
  const roomIn = (frame: AppShellFrame) => size.width - frame.nav - frame.column;
  /** How wide a pane is; `undefined` for one that covers all it lies over. */
  const paneWidth = (kind: AppShellPaneKind, frame: AppShellFrame) => {
    const main =
      frame.list && (kind === "look" || kind === "side") ? latest(mains)?.[0] : undefined;
    return appShellPaneWidth(kind, roomIn(frame), frame.list, main && lanesIn(main));
  };
  /** The pane on top, and the one that stands beside the content. */
  const topOf = ({ pane, over }: AppShellState) => over ?? pane;
  const besideOf = ({ pane }: AppShellState) =>
    pane === "read" || pane === "stay" ? pane : undefined;
  const isPhone = ({ layout }: AppShellState) => layout === "phone" || layout === "phone-wide";
  const hasPane = (kind: AppShellPaneKind, state: AppShellState) =>
    kind !== "stay" || frameOf(state).list > 0;
  const widthsOf = (state: AppShellState): AppShellWidths => {
    const steps = { ...APP_SHELL_WIDTH_STEPS, ...live(options.widthSteps) };
    const frame = frameOf(state);
    const beside = besideOf(state);
    const top = topOf(state);
    const main = roomIn(frame) - (beside ? (paneWidth(beside, frame) ?? 0) : 0);
    const pane = top && (paneWidth(top, frame) ?? roomUnder(top, frame));
    return {
      window: widthStep(size.width, steps.window),
      main: widthStep(main, steps.main),
      pane: widthStep(pane ?? 0, steps.pane),
    };
  };
  /** What a pane that covers all it lies over has: `full` the column of places as well. */
  const roomUnder = (kind: AppShellPaneKind, frame: AppShellFrame) =>
    roomIn(frame) + (kind === "full" ? frame.column : 0);

  const atFirst: AppShellState = {
    layout: "desk",
    solo: isSolo(),
    touch: false,
    width: { window: 0, main: 0, pane: 0 },
    nav: true,
    bar: true,
    dock: true,
    index: undefined,
    indexOverflows: false,
    player: false,
    actions: false,
    pane: undefined,
    over: undefined,
    covered: undefined,
    cover: 0,
    main: undefined,
    folded: [],
  };
  const store = createStore<AppShellState>({ ...atFirst, width: widthsOf(atFirst) });
  /** Its own store: the dock steps aside in the middle of a scroll, and renders nothing again. */
  const dock = createStore({ hidden: false });

  /** The panes that are open, the one on top last. One on its way out (`Presence`) is not. */
  const openPanes = (state: AppShellState) =>
    placed(panes)
      .filter(([element, { kind }]) => hasPane(kind, state) && !isLeaving(element))
      .sort(([, a], [, b]) => a.level - b.level);
  const isLeaving = (pane: HTMLElement) => pane.getAttribute("aria-hidden") === "true";

  /** Whether a part lies under a pane, out of reach until that closes. */
  const isUnder = (name: "index" | "main", state = store.getState()) => {
    if (name === "main") return state.covered !== undefined;
    // On a phone the places give way to any pane.
    return state.covered === "all" || (isPhone(state) && topOf(state) !== undefined);
  };

  /* The dock of a phone */

  /** Written here alone: a runtime that rendered it too would put back what it last found there. */
  const markDock = () => shell?.toggleAttribute("data-dock-hidden", dock.getState().hidden);
  /** Watches the view whose reader sent the dock away, for as long as it is. */
  let sender: ResizeObserver | undefined;
  const setDock = (hidden: boolean, scroller?: HTMLElement) => {
    const next = hidden && store.getState().layout === "phone" && !isSolo();
    if (dock.getState().hidden === next) return;
    dock.setState({ hidden: next });
    sender?.disconnect();
    const Sizes = next && scroller ? view()?.ResizeObserver : undefined;
    // With that view gone, what comes in its place may have nothing to scroll back.
    sender =
      Sizes &&
      new Sizes(() => isDrawn(scroller as Element) || setDock(topOf(store.getState()) === "full"));
    sender?.observe(scroller as Element);
    markDock();
    standNotices();
  };
  /** Whether a `full` pane has actions of its own on a phone: its bar and the dock are one then. */
  const hasDock = (state: AppShellState) => state.actions && topOf(state) === "full";
  const inDock = (node: Element) =>
    (hasDock(store.getState()) && node.closest(part("paneBar")) !== null) ||
    [navs, indexes, docks, actions].some((places) =>
      placed<unknown>(places).some(([element]) => element.contains(node)),
    );
  // CSS can grow both rows with text. Cache their border boxes, not a layout read on every scroll.
  const heights = new WeakMap<HTMLElement, number>();
  const watchHeight = (element: HTMLElement | null) => {
    const Sizes = element?.ownerDocument.defaultView?.ResizeObserver;
    if (!element || !Sizes) return NOTHING;
    const observer = new Sizes(([entry]) => {
      const height = entry?.borderBoxSize?.[0]?.blockSize ?? element.offsetHeight;
      if (heights.get(element) === height) return;
      heights.set(element, height);
      if (store.getState().layout === "phone") standNotices();
    });
    observer.observe(element, { box: "border-box" });
    return () => {
      observer.disconnect();
      heights.delete(element);
    };
  };
  /** How much of the end of a phone its dock takes. */
  const dockHeight = (state: AppShellState) => {
    const { player, base } = frameOf(state);
    if (state.layout !== "phone") return player + base;
    const room = <T>(places: Places<T>, minimum: number) => {
      if (!minimum) return 0;
      let height = minimum;
      for (const element of places.keys()) height = Math.max(height, heights.get(element) ?? 0);
      return height;
    };
    return room(docks, player) + (state.actions ? room(actions, base) : room(navs, base));
  };
  const mayStepAside = (scroller: HTMLElement, left: number, state: AppShellState) => {
    const page = scroller.ownerDocument;
    const focused = page.activeElement;
    const height = dockHeight(state);
    if (
      height === 0 ||
      left < height ||
      [...notices].some((notice) => notice.isOpen()) ||
      openOverlays(page).length > 0 ||
      (focused?.matches(":focus-visible") && inDock(focused))
    )
      return false;
    if (topOf(state) === "full") return true;
    // A row of the page's own under what scrolls stands on the dock, which stays for it.
    const edge = (shell?.getBoundingClientRect().bottom ?? 0) - size.below - height;
    return scroller.getBoundingClientRect().bottom > edge + 1;
  };
  const onScroll = (event: Event) => {
    const state = store.getState();
    const scroller = event.target as HTMLElement;
    const within = scroller.closest<HTMLElement>(`${part("main")}, ${part("pane")}`);
    // A list inside a card is not what the reader reads through, nor is what opened over the page.
    if (!isPhone(state) || within === null || scroller.clientHeight < size.height / 2) return;
    if (openOverlays(scroller.ownerDocument).some((entry) => entry.content()?.contains(scroller)))
      return;
    const left = scroller.scrollHeight - scroller.clientHeight;
    // Past its ends a view only springs back.
    const top = clamp(scroller.scrollTop, 0, left);
    const { clientWidth: width, clientHeight: height } = scroller;
    // Where the page itself moved it, to a line it follows or a place it comes back to, is not read.
    const at = top - movedBy(scroller);
    let last = scrolls.get(scroller);
    // Of another size it was laid out anew: what it holds was put back in its place, not read on.
    if (last?.width !== width || last.height !== height) last = { at, travel: 0, width, height };
    const by = at - last.at;
    const travel = by * last.travel >= 0 ? last.travel + by : by;
    scrolls.set(scroller, { at, travel, width, height });
    reached.set(within, top);
    followRow();
    // Under a `full` pane with no actions of its own the dock is away until that closes.
    const isAway = topOf(state) === "full" && !hasDock(state);
    if ((by === 0 && top > 0) || state.layout !== "phone" || isAway) return;
    const { down, up } = { ...TRAVEL, ...live(options.hideOnScroll) };
    if (top === 0 || travel <= -up) setDock(false);
    else if (travel >= down && mayStepAside(scroller, left, state)) setDock(true, scroller);
  };

  /** With a phone on its side the places go up with the content they stand on. */
  let rowGone = 0;
  const followRow = (focused = false) => {
    const main = latest(mains)?.[0];
    const state = store.getState();
    const goes = main !== undefined && state.layout === "phone-wide" && !focused;
    const gone = goes ? Math.min(reached.get(main) ?? 0, frameOf(state).row) : 0;
    if (gone === rowGone) return;
    rowGone = gone;
    // On the row alone: from the shell, all of the page would have to be looked at for it.
    latest<unknown>(indexes)?.[0].style.setProperty("--wui-app-shell-row-gone", px(gone));
  };

  /** The modal at the end of the window that has the notices, heard as its height changes. */
  let modal: { element: HTMLElement; leave: () => void } | undefined;
  const watchModal = (element?: HTMLElement) => {
    if (modal?.element === element) return;
    modal?.leave();
    const window = view();
    if (element === undefined || window === undefined) {
      modal = undefined;
      return;
    }
    const sizes =
      typeof window.ResizeObserver === "function" ? new window.ResizeObserver(standNotices) : null;
    // A sheet goes to another of its heights as a whole.
    const moved = (event: Event) => {
      if (event.target === element) standNotices();
    };
    modal = {
      element,
      leave: both(listen(element, "transitionend", moved), () => sizes?.disconnect()),
    };
    sizes?.observe(element, { box: "border-box" });
  };
  /**
   * Where in it they stand: over a sheet that leaves them the room, and else at its end. Where they
   * would cover a button there that no scroll takes away, under its first row, if that is free.
   */
  const standIn = (element: HTMLElement): { top?: number; end: number; below: number } => {
    const height = element.ownerDocument.documentElement.clientHeight;
    const { translate, paddingTop } = view()?.getComputedStyle(element) ?? {};
    // Where it comes to rest. As it opens it is still on its way there (`transform`).
    const down = Number.parseFloat(translate?.split(" ")[1] ?? "") || 0;
    const top = height - element.offsetHeight + down;
    if (top >= NOTICE_ROOM.over) return { end: height - top, below: 0 };
    const box = element.getBoundingClientRect();
    const row = (Number.parseFloat(paddingTop ?? "") || 0) + PANE_BAR;
    const buttons = focusableElements(element);
    const isFree = (from: number) =>
      !buttons.some((button) => {
        // By its middle: a cover that is as large as the page still has room to be pressed.
        const { top, bottom } = button.getBoundingClientRect();
        const middle = (top + bottom) / 2;
        const covered = middle > from && middle < from + NOTICE_ROOM.line;
        return covered && !scrollsAway(button, element);
      });
    if (isFree(box.bottom - NOTICE_ROOM.line) || !isFree(box.top + row))
      return { end: 0, below: size.below };
    return { top: Math.max(0, top) + row, end: 0, below: 0 };
  };

  /** Stands the notices on the dock's edge, in the middle of the content or of the pane over it. */
  function standNotices() {
    if (shell === undefined || notices.size === 0) return;
    const page = shell.ownerDocument.documentElement;
    const state = store.getState();
    const frame = frameOf(state);
    const top = topOf(state);
    let from = 0;
    let width = size.width;
    if (!isPhone(state)) {
      const beside = besideOf(state);
      const own = top && (paneWidth(top, frame) ?? roomUnder(top, frame));
      // Beside a list it is said to the list, unless the pane covers that too.
      const apart = own !== undefined && !(top === beside && frame.list > 0);
      width = apart ? own : roomIn(frame) - (beside ? (paneWidth(beside, frame) ?? 0) : 0);
      from = apart ? size.width - width : frame.nav + frame.column;
    }
    const box = shell.getBoundingClientRect();
    const isRtl = readDirection(shell) === "rtl";
    const startOf = ({ left, right }: DOMRect) => (isRtl ? page.clientWidth - right : left);
    const under = dock.getState().hidden ? 0 : dockHeight(state);
    const onDock = {
      top: undefined as number | undefined,
      start: startOf(box) + from,
      width,
      end: page.clientHeight - box.bottom + (under > 0 ? under + size.below : 0),
      // On the edge of the screen it keeps clear of the strip for the phone's gestures itself.
      below: under > 0 ? 0 : size.below,
    };
    let holder: HTMLElement | undefined;
    for (const { element, above } of notices) {
      const dialog = element.closest<HTMLElement>('[role="dialog"]');
      const over = dialog?.getBoundingClientRect();
      const middle = onDock.start + width / 2;
      // Above a small window that floats there, where it would lie on some of that.
      const edge = page.clientHeight - onDock.end;
      const reach = (element.firstElementChild?.getBoundingClientRect().width ?? 0) / 2;
      let foot = edge;
      for (const float of above()) {
        const lies = float.getBoundingClientRect();
        const apart = Math.abs(startOf(lies) + lies.width / 2 - middle) >= lies.width / 2 + reach;
        if (!apart && lies.bottom > foot - NOTICE_ROOM.line && lies.top < foot) foot = lies.top;
      }
      let spot = foot < edge ? { ...onDock, below: edge - foot } : onDock;
      // It is in a dialog that lies over that edge (a sheet, a film that covers the window) …
      if (
        over !== undefined &&
        over.bottom >= page.clientHeight &&
        startOf(over) <= middle &&
        startOf(over) + over.width >= middle
      ) {
        spot = { ...onDock, start: startOf(over), width: over.width };
        // … and stands at its edge, but for one that leaves the dock in reach.
        if (dialog?.getAttribute("aria-modal") === "true") {
          spot = { ...spot, ...standIn(dialog) };
          holder = dialog;
        }
      }
      for (const [name, length] of Object.entries(spot)) {
        const property = `--wui-app-shell-notice-${name}`;
        if (length === undefined) element.style.removeProperty(property);
        else element.style.setProperty(property, px(length));
      }
    }
    watchModal(holder);
  }

  /* Focus */

  /**
   * Once the parts have been rendered: focus that is on nothing now, or on something a pane covers,
   * goes back to where it was as the pane that has gone opened, or else to what is on top.
   */
  let settling: number | undefined;
  const settleFocus = (back?: HTMLElement) => {
    const window = view();
    if (settling !== undefined) window?.cancelAnimationFrame(settling);
    settling = window?.requestAnimationFrame(() => {
      settling = undefined;
      const now = window.document.activeElement;
      if (now !== null && now !== window.document.body && isShown(now)) return;
      const target = back?.isConnected && isShown(back) ? back : (shown.top ?? shown.main);
      target?.focus({ preventScroll: true });
    });
  };
  const turnTo = (top: HTMLElement | undefined, state: AppShellState) => {
    const before = shown.top;
    if (shell === undefined || top === before) return;
    const focused = shell.ownerDocument.activeElement as HTMLElement | null;
    const from = focused !== null && shell.contains(focused) ? focused : undefined;
    const closed =
      before !== undefined && !openPanes(state).some(([element]) => element === before);
    const back = closed ? origins.get(before) : from;
    if (closed) origins.delete(before);
    if (top && back && !top.contains(back) && !origins.has(top)) origins.set(top, back);
    if (closed || from !== undefined) settleFocus(closed ? back : undefined);
  };

  /** The regions F6 goes round, in the order they are read: those that are there and in reach. */
  const regions = (page: Document) => {
    const all = [
      ...[bars, navs, actions, indexes, mains].map((places) => latest<unknown>(places)?.[0]),
      ...openPanes(store.getState()).map(([element]) => element),
      ...Array.from(notices, (notice) => (notice.isOpen() ? notice.region() : undefined)),
      latest(docks)?.[0],
    ].filter((element): element is HTMLElement => element !== undefined && isShown(element));
    const dialog = openOverlays(page)
      .map((entry) => entry.content() as HTMLElement | null)
      .filter((content) => content?.getAttribute("role") === "dialog")
      .pop();
    if (!dialog) return all;
    // Nothing behind a modal can be reached, though nothing on it says so.
    const isModal = dialog.getAttribute("aria-modal") === "true";
    return [dialog, ...all.filter((element) => !isModal || dialog.contains(element))];
  };
  /** Where F6 puts focus in `region`: where it last was, else on it, or on the first it holds. */
  const entryOf = (region: HTMLElement): HTMLElement | undefined => {
    const last = visited.get(region);
    if (last && region.contains(last) && isShown(last)) return last;
    return region.hasAttribute("tabindex") ? region : focusableElements(region)[0];
  };
  const onKey = (event: Event) => {
    if ((event as KeyboardEvent).key !== "F6" || event.defaultPrevented || !shell) return;
    if (isShortcut(event as WeiUIEvent)) return;
    const page = shell.ownerDocument;
    const round = regions(page);
    const at = round.findIndex((region) => region.contains(page.activeElement));
    // Those after the one focus is in, and round to those before it.
    const others = [...round.slice(at + 1), ...round.slice(0, Math.max(at, 0))];
    if ((event as KeyboardEvent).shiftKey) others.reverse();
    for (const region of others) {
      const target = entryOf(region);
      // A row at the top with a title alone has nothing to stop at.
      if (target === undefined) continue;
      prevent(event as WeiUIEvent);
      target.focus();
      return;
    }
  };
  /** Where focus is remembered, for F6 to come back to: a dialog may be written in any of the others. */
  const remembered = [
    '[role="dialog"]',
    ...["bar", "nav", "actions", "index", "main", "pane", "dock"].map(part),
  ].join();
  const onFocus = (event: Event) => {
    const target = event.target as HTMLElement;
    const region = target.closest<HTMLElement>(remembered);
    if (region) visited.set(region, target);
    if (target.matches(":focus-visible") && inDock(target)) setDock(false);
    followRow(region?.matches(part("index")));
  };

  /* Where everything stands */

  /** Another layout is there at once: only a dock that steps aside, or comes up, glides. */
  let still: number | undefined;
  const standStill = () => {
    const window = view();
    if (shell === undefined || window === undefined) return;
    if (still !== undefined) window.cancelAnimationFrame(still);
    shell.style.setProperty("--wui-app-shell-glide", "0s");
    // The layout is rendered by the first of these frames, and painted by the second.
    still = window.requestAnimationFrame(() => {
      still = window.requestAnimationFrame(() => {
        still = undefined;
        shell?.style.removeProperty("--wui-app-shell-glide");
      });
    });
  };

  /** How far down a pane over a `full` one begins: under its bar, and the tabs right under that. */
  let paneTop = PANE_BAR;
  const isOverFull = (level: 1 | 2, state: AppShellState) =>
    level === 2 && state.pane === "full" && !isPhone(state);
  const standOver = () => {
    const state = store.getState();
    const [full] =
      openPanes(state).find(([, { kind, level }]) => kind === "full" && level === 1) ?? [];
    const body = partIn(full, "paneBody");
    if (!full || !body) return;
    const tabs = body.querySelector('[role="tablist"]')?.getBoundingClientRect();
    const isFirst = tabs !== undefined && tabs.top - body.getBoundingClientRect().top < 1;
    paneTop = (partIn(full, "paneBar")?.offsetHeight ?? 0) + (isFirst ? tabs.height : 0);
    for (const [element, { level }] of panes) {
      if (isOverFull(level, state))
        element.style.setProperty("--wui-app-shell-pane-top", px(paneTop));
    }
  };

  let measured = false;
  /** Sees to everything that the window and the parts on the page decide. */
  const arrange = () => {
    const before = store.getState();
    // One that is not laid out, in something hidden, keeps the layout it had.
    const layout =
      size.width === 0
        ? before.layout
        : appShellLayout(
            size,
            { ...APP_SHELL_BREAKPOINTS, ...live(options.breakpoints) },
            live(options.hysteresis ?? 24),
            measured ? before.layout : undefined,
          );
    measured ||= size.width > 0;
    const main = latest(mains)?.[0];
    const index = latest(indexes);
    const next: AppShellState = {
      ...before,
      layout,
      solo: isSolo(),
      touch: size.touch,
      nav: placed(navs).length > 0,
      bar: placed(bars).length > 0,
      dock: placed(docks).length > 0,
      index: index && appShellIndexForm(layout, index[1]),
      player: latest(docks)?.[1] ?? false,
      main: main?.id,
    };
    next.actions = isPhone(next) && !isSolo() && placed(actions).length > 0;
    const open = openPanes(next);
    const kindAt = (level: number) =>
      open.filter(([, pane]) => pane.level === level).pop()?.[1].kind;
    next.pane = kindAt(1);
    next.over = kindAt(2);
    const frame = frameOf(next);
    next.cover =
      open.filter(([, { kind }]) => paneWidth(kind, frame) === undefined).pop()?.[1].level ?? 0;
    const leavesPlaces = next.index === "column" && !open.some(([, { kind }]) => kind === "full");
    next.covered = next.cover === 0 ? undefined : leavesPlaces ? "content" : "all";
    const width = widthsOf(next);
    const { width: last } = before;
    if (width.window !== last.window || width.main !== last.main || width.pane !== last.pane)
      next.width = width;
    if (layout !== before.layout) standStill();
    updateStore(store, next);

    for (const [element, { kind }] of panes) {
      const own = paneWidth(kind, frame);
      element.style.setProperty("--wui-app-shell-pane", own === undefined ? "auto" : px(own));
    }
    if (next.pane === "look" && next.covered === undefined)
      shell?.style.setProperty("--wui-app-shell-cut", px(paneWidth("look", frame) ?? 0));
    if (isOverFull(2, next) && next.over !== undefined) standOver();
    const top = open[open.length - 1]?.[0];
    // Another page, another pane, another layout: the dock is there again, but for a `full` pane.
    if (
      top !== shown.top ||
      main !== shown.main ||
      layout !== before.layout ||
      next.solo !== before.solo ||
      topOf(next) !== topOf(before)
    )
      setDock(topOf(next) === "full");
    else if (dock.getState().hidden) setDock(true);
    turnTo(top, next);
    shown = { main, top };
    measureCells();
    followRow();
    standNotices();
    if (layout !== before.layout) options.onLayoutChange?.(layout);
  };
  const measure = () => {
    const window = view();
    if (shell === undefined || window === undefined) return;
    const taken = live(options.keyboard) === "avoid" ? readKeyboardInset(window) : 0;
    if (taken !== keyboard) {
      keyboard = taken;
      shell.style.setProperty("--wui-app-shell-keyboard", px(keyboard));
    }
    const below = window.getComputedStyle(shell).getPropertyValue("--wui-app-shell-below");
    size = {
      width: shell.clientWidth,
      height: shell.clientHeight + keyboard,
      touch: readEnvironment("pointer", window) === "coarse",
      below: Number.parseFloat(below) || 0,
    };
    arrange();
  };
  /** Before the shell itself is on the page its parts only gather. */
  const rearrange = () => {
    if (shell !== undefined) arrange();
  };

  /** Keeps a part among `places` while it is on the page. */
  const place = <Fact>(places: Places<Fact>, element: HTMLElement | null, fact: Fact) => {
    if (element === null) return NOTHING;
    places.set(element, fact);
    rearrange();
    return () => {
      places.delete(element);
      // Once the runtime is done: a page takes its parts away before the next one brings its own.
      queueMicrotask(rearrange);
    };
  };

  /** The height of what stands under the player beside the screen of a phone on its side. */
  let cells = 0;
  const measureCells = () => {
    const isWide = store.getState().layout === "phone-wide";
    // The actions lie over the navigation, and may be more than its items.
    const under = isWide ? [latest(navs), latest(actions)] : [];
    const taken = Math.max(0, ...under.map((each) => each?.[0].offsetHeight ?? 0));
    if (taken === cells) return;
    cells = taken;
    shell?.style.setProperty("--wui-app-shell-cells", px(cells));
  };
  /** What of the navigation its height has no room for, from the last item on. */
  const fold = (list: HTMLElement) => {
    const beside = !isPhone(store.getState());
    const room = beside ? list.clientHeight : 0;
    if (beside && room === 0) return;
    // A menu around an item marks its element as a part of its own: found from the link in it.
    const items = beside
      ? Array.from(list.querySelectorAll(part("navLink")), (link) =>
          link.closest<HTMLElement>("[data-value]"),
        )
      : [];
    const folded = items
      .filter((item) => item !== null)
      .slice(NEVER_FOLDED)
      .filter((item) => item.offsetTop + item.offsetHeight > room + 1)
      .map((item) => item.getAttribute("data-value") ?? "");
    measureCells();
    if (String(folded) !== String(store.getState().folded)) updateStore(store, { folded });
  };

  /** Where the last pull on the player has come to: one finger pulls one dock at a time. */
  let pull: AppShellDockPull = { state: "cancel", progress: 0, distance: 0 };
  /** Calls `expand` as a finger has pulled `element`, a phone's player, up, `told` on its way. */
  const watchPullUp = (element: HTMLElement, expand: () => void, told: () => void) => {
    const tell = (state: AppShellDockPull["state"], up: number, opens = false) => {
      const distance = Math.max(0, up);
      pull = { state, distance, progress: opens ? 1 : Math.min(1, distance / EXPAND_PULL) };
      told();
    };
    return watchPull(element, {
      takes: (down) => !down && store.getState().layout === "phone",
      pulled: (distance) => tell("move", -distance),
      ended: (release) => {
        if (release === undefined) return tell("cancel", 0);
        const up = { distance: -release.distance, speed: -release.speed };
        const opens = pulledAway(up, EXPAND_PULL);
        tell("release", up.distance, opens);
        if (opens) expand();
      },
    });
  };

  /** Keeps the current place in view, and knows whether all of them fit. */
  const watchPlaces = (index: HTMLElement, list: HTMLElement) => {
    const page = list.ownerDocument.defaultView;
    const expand = () => index.querySelector<HTMLElement>(part("indexExpand"));
    let seen: Element | null = null;
    const look = () => {
      if (list.clientWidth === 0) return;
      const room = list.clientWidth + (expand()?.offsetWidth ?? 0);
      // From the first to the last of them: what they scroll in has more room at its end. An item
      // that opens a menu has taken on the name of the menu's trigger, its button has not.
      const places = list.querySelectorAll(part("indexButton"));
      const first = places[0]?.getBoundingClientRect();
      const last = places[places.length - 1]?.getBoundingClientRect();
      const taken =
        first && last ? Math.max(first.right, last.right) - Math.min(first.left, last.left) : 0;
      if (latest(indexes)?.[0] === index) updateStore(store, { indexOverflows: taken > room + 1 });
      const current = list.querySelector('[aria-current="true"]');
      if (current === null) return;
      const box = list.getBoundingClientRect();
      const own = current.getBoundingClientRect();
      const left = scrollFor(box.left, box.right, own.left, own.right);
      const top = scrollFor(box.top, box.bottom, own.top, own.bottom);
      const glides = seen !== null && seen !== current && allowsMotion(list);
      seen = current;
      if (left !== 0 || top !== 0)
        list.scrollBy({ left, top, behavior: glides ? "smooth" : "instant" });
    };
    // A count that changes in a place does not take back a list the reader has scrolled.
    const inPlace = ({ type, target }: MutationRecord) =>
      type === "childList" && (target as Element).closest(part("indexButton")) !== null;
    const changes = page
      ? new page.MutationObserver((records) => {
          if (!records.every(inPlace)) look();
        })
      : undefined;
    changes?.observe(list, { attributeFilter: ["aria-current"], childList: true, subtree: true });
    return both(watchBox(list, look), () => changes?.disconnect());
  };

  const chosen =
    ({ href, onSelect }: AppShellItemOptions) =>
    (event: WeiUIEvent) => {
      if (onSelect === undefined) return;
      // The browser opens it somewhere else.
      if (href !== undefined && (isExternalHref(href) || asksForNewTab(event))) return;
      prevent(event);
      onSelect();
    };

  const controller: AppShellController = {
    ...baseController(store),
    getFacts: () => {
      const { layout, touch, width, folded, index, covered, cover } = store.getState();
      const { hidden: dockHidden } = dock.getState();
      return { layout, touch, width, solo: isSolo(), folded, dockHidden, index, covered, cover };
    },
    watchFacts: (listener) => both(store.subscribe(listener), dock.subscribe(listener)),
    showDock: (shown = true) => setDock(!shown),
    hasPane: (kind) => hasPane(kind, store.getState()),
    getIndexForm: (presentation = "auto") =>
      appShellIndexForm(store.getState().layout, presentation),
    getBadge: (count) => (count ? (count > 99 ? "99+" : String(count)) : undefined),
    getSkipLabel: () => live(options.skipLabel) || text.strings().skip,

    getRootProps: () => {
      const state = store.getState();
      const frame = frameOf(state);
      return {
        attributes: {
          ...semanticPart(COMPONENT, "root"),
          "data-layout": state.layout,
          "data-index": state.index,
          "data-pane": topOf(state),
          "data-covered": state.covered,
          "data-cut": state.pane === "look" && state.covered === undefined ? "" : undefined,
          "data-player": state.player ? "" : undefined,
          "data-actions": state.actions ? "" : undefined,
          "data-dock": frame.player || frame.base ? "" : undefined,
        },
        style: {
          "--wui-app-shell-nav": px(frame.nav),
          "--wui-app-shell-bar": px(frame.bar),
          "--wui-app-shell-column": px(frame.column),
          "--wui-app-shell-row": px(frame.row),
          "--wui-app-shell-player": px(frame.player),
          "--wui-app-shell-base": px(frame.base),
          "--wui-app-shell-beside": appShellBeside(state.pane, frame),
          // A column that is always there reaches the end of the window, beside the dock.
          "--wui-app-shell-aside":
            state.pane === "stay" ? appShellBeside(state.pane, frame) : undefined,
          "--wui-app-shell-cut":
            state.pane === "look" && state.covered === undefined
              ? px(paneWidth("look", frame) ?? 0)
              : undefined,
          "--wui-app-shell-cells": px(cells),
          "--wui-app-shell-keyboard": px(keyboard),
          "--wui-app-shell-glide": still === undefined ? undefined : "0s",
        },
      };
    },
    getSkipProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "skip"),
        href: `#${store.getState().main ?? ids.part("main")}`,
      },
      listeners: {
        // The address stays: it says which page this is.
        click: (event) => {
          prevent(event);
          (store.getState().covered ? shown.top : latest(mains)?.[0])?.focus();
        },
      },
    }),
    getNavProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "nav"),
        "aria-label": text.strings().nav,
        hidden: isSolo() || undefined,
        inert: store.getState().actions || undefined,
      },
    }),
    getNavItemsProps: () => ({ attributes: semanticPart(COMPONENT, "navItems") }),
    getNavPinnedProps: () => ({ attributes: semanticPart(COMPONENT, "navPinned") }),
    getNavItemProps: ({ value } = {}) => ({
      attributes: {
        ...semanticPart(COMPONENT, "navItem"),
        "data-value": value,
        "data-folded":
          value !== undefined && store.getState().folded.includes(value) ? "" : undefined,
      },
    }),
    getNavLinkProps: (item = {}) => {
      const isAway = isExternalHref(item.href);
      return {
        attributes: {
          ...semanticPart(COMPONENT, "navLink"),
          href: item.href,
          target: isAway ? "_blank" : undefined,
          rel: isAway ? "noopener noreferrer" : undefined,
          type: item.href === undefined ? "button" : undefined,
          "aria-current": item.current ? "page" : undefined,
        },
        listeners: { click: chosen(item) },
      };
    },
    getBarProps: () => {
      const state = store.getState();
      return {
        attributes: {
          ...semanticPart(COMPONENT, "bar"),
          hidden: isPhone(state) || isSolo() || undefined,
        },
      };
    },
    getIndexProps: (presentation = "auto") => {
      const state = store.getState();
      const form = appShellIndexForm(state.layout, presentation);
      return {
        attributes: {
          ...semanticPart(COMPONENT, "index"),
          "data-form": form,
          "data-overflows": state.indexOverflows && form !== "column" ? "" : undefined,
          "aria-label": text.strings().index,
          hidden: (form === "tabs" && isSolo()) || undefined,
          inert: isUnder("index", state) || undefined,
        },
        style: { "--wui-app-shell-row-gone": px(rowGone) },
      };
    },
    getIndexListProps: () => ({ attributes: semanticPart(COMPONENT, "indexList") }),
    getIndexExpandProps: (label) => {
      const { indexOverflows, index } = store.getState();
      return {
        attributes: {
          ...semanticPart(COMPONENT, "indexExpand"),
          type: "button",
          "aria-label": label || text.strings().expand,
          hidden: !indexOverflows || index === "column" || undefined,
        },
      };
    },
    getIndexActionProps: () => ({
      attributes: { ...semanticPart(COMPONENT, "indexAction"), type: "button" },
    }),
    getIndexEndProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "indexEnd"),
        hidden: store.getState().layout !== "phone" || undefined,
      },
    }),
    getIndexGroupProps: (label) => ({
      attributes: { ...semanticPart(COMPONENT, "indexGroup"), role: "group", "aria-label": label },
    }),
    getIndexItemProps: ({ value } = {}) => ({
      attributes: { ...semanticPart(COMPONENT, "indexItem"), "data-value": value },
    }),
    getIndexButtonProps: (item = {}) => ({
      attributes: {
        ...semanticPart(COMPONENT, "indexButton"),
        type: "button",
        "aria-current": item.current ? "true" : undefined,
      },
      listeners: { click: chosen(item) },
    }),
    getMainProps: (key) => ({
      attributes: {
        ...semanticPart(COMPONENT, "main"),
        id: ids.part("main", key),
        tabindex: -1,
        "aria-label": text.strings().main,
        inert: isUnder("main") || undefined,
      },
    }),
    getPaneProps: ({ kind, level, label }) => {
      const state = store.getState();
      const width = paneWidth(kind, frameOf(state));
      return {
        attributes: {
          ...semanticPart(COMPONENT, "pane"),
          "data-kind": kind,
          "data-level": level,
          // It covers the content, all of it, rather than having a width of its own.
          "data-cover": width === undefined ? "" : undefined,
          // Another one has taken the place of the content over it.
          "data-under": level === 1 && state.cover === 2 ? "" : undefined,
          tabindex: -1,
          "aria-label": label,
          hidden: !hasPane(kind, state) || undefined,
          inert: (level === 1 && state.over !== undefined) || undefined,
        },
        style: {
          "--wui-app-shell-pane": width === undefined ? "auto" : px(width),
          "--wui-app-shell-pane-top": isOverFull(level, state) ? px(paneTop) : undefined,
        },
      };
    },
    getPaneBarProps: () => ({ attributes: semanticPart(COMPONENT, "paneBar") }),
    getPaneBackProps: (onBack) => ({
      attributes: { ...semanticPart(COMPONENT, "paneBack"), type: "button" },
      listeners: { click: () => onBack?.() },
    }),
    getPaneBodyProps: () => ({ attributes: semanticPart(COMPONENT, "paneBody") }),
    getDockProps: (player = false) => ({
      attributes: {
        ...semanticPart(COMPONENT, "dock"),
        "aria-label": text.strings().dock,
        hidden: isSolo() || (isPhone(store.getState()) && !player) || undefined,
      },
    }),
    getDockPull: () => pull,
    getActionsProps: () => ({
      attributes: {
        ...semanticPart(COMPONENT, "actions"),
        "aria-label": text.strings().actions,
        hidden: isSolo() || !isPhone(store.getState()) || undefined,
      },
    }),

    connect: (root) => {
      const window = root?.ownerDocument.defaultView;
      if (root === null || !window) return NOTHING;
      shell = root;
      const page = root.ownerDocument.documentElement;
      page.setAttribute(PAGE, "");
      const leave = keepShell(root, controller);
      markDock();
      const sizes =
        typeof window.ResizeObserver === "function" ? new window.ResizeObserver(measure) : null;
      sizes?.observe(root);
      measure();
      return both(
        subscribeEnvironment("pointer", measure, window),
        subscribeEnvironment("keyboardInset", measure, window),
        // A scroll does not bubble: it is heard on its way down.
        listen(root, "scroll", onScroll, { capture: true, passive: true }),
        listen(root, "focusin", onFocus),
        listen(root.ownerDocument, "keydown", onKey),
        watchToastHost(root.ownerDocument, standNotices),
        () => {
          sizes?.disconnect();
          sender?.disconnect();
          watchModal();
          leave();
          shell = undefined;
          if (page.querySelector(part("root")) === null) page.removeAttribute(PAGE);
        },
      );
    },
    getRules: () =>
      JSON.stringify([
        isSolo(),
        live(options.breakpoints),
        live(options.widthSteps),
        live(options.hysteresis),
        live(options.keyboard),
      ]),
    refresh: measure,
    resize: (window) => {
      size = { ...size, touch: false, ...window };
      arrange();
    },
    placeNav: (nav) => {
      const list = partIn(nav, "navItems");
      return both(
        place(navs, nav, true),
        watchHeight(nav),
        list ? watchBox(list, () => fold(list), true) : NOTHING,
      );
    },
    placeBar: (bar) => place(bars, bar, true),
    placeIndex: (index, presentation = "auto") => {
      const list = partIn(index, "indexList");
      return both(
        place(indexes, index, presentation),
        index && list ? watchPlaces(index, list) : NOTHING,
      );
    },
    placeMain: (main) => {
      const look = () => {
        // A page that is kept while another shows comes and goes without a word: its size tells.
        if (latest(mains)?.[0] !== shown.main) rearrange();
        if (main) tellScrolls(main);
      };
      return both(place(mains, main, true), main ? watchBox(main, look) : NOTHING);
    },
    placePane: (element, pane) => {
      const window = element?.ownerDocument.defaultView;
      const leaving = window ? new window.MutationObserver(rearrange) : undefined;
      if (element) leaving?.observe(element, { attributeFilter: ["aria-hidden"] });
      const body = partIn(element, "paneBody");
      const look = () => {
        if (body) tellScrolls(body);
        standOver();
      };
      return both(place(panes, element, pane), body ? watchBox(body, look) : NOTHING, () =>
        leaving?.disconnect(),
      );
    },
    placeDock: (element, player = false, onExpand, onPull = NOTHING) =>
      both(
        place(docks, element, player),
        watchHeight(element),
        element && onExpand ? watchPullUp(element, onExpand, onPull) : NOTHING,
      ),
    placeActions: (element) =>
      both(
        place(actions, element, true),
        watchHeight(element),
        element ? watchBox(element, measureCells) : NOTHING,
      ),
    placeNotice: (notice) => {
      notices.add(notice);
      standNotices();
      return () => {
        notices.delete(notice);
      };
    },
  };
  return controller;
}
