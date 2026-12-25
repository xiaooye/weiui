// Generated from packages/core/src/blueprint/components/app-shell.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated cc5db96e9a6ccf3c
import type {
  AppShellBreakpoints,
  AppShellDockPull,
  AppShellLayout,
  AppShellWidths,
} from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Fills the window, and stands its parts in it by its size, from a phone to a wide screen. The
 * page itself does not scroll: its content does.
 */
export interface AppShellProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "id"
    | "solo"
    | "breakpoints"
    | "widthSteps"
    | "hysteresis"
    | "hideOnScroll"
    | "keyboard"
    | "skipLabel"
    | "onLayoutChange"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * Puts the navigation, the row at the top and the dock away, for a video, a game, a book: a
   * `full` pane has the whole window then.
   */
  solo?: boolean;
  /** Where one layout ends and the next begins, in pixels; those not given keep their default. */
  breakpoints?: Partial<AppShellBreakpoints>;
  /** The widths, in pixels, at which `width` changes for those who read it: at no other. */
  widthSteps?: Partial<AppShellWidths<readonly number[]>>;
  /** How far past its line, in pixels, a layout with more room is taken. */
  hysteresis?: number;
  /**
   * How far, in pixels, the content of a phone is scrolled down before its dock steps aside, and
   * up before it is back: 56 and 14.
   */
  hideOnScroll?: { down?: number; up?: number };
  /** Whether an on-screen keyboard covers the end of the shell, or the shell ends above it. */
  keyboard?: "cover" | "avoid";
  /**
   * The words of the link to the content, the first stop of the Tab key. Default: "Skip to
   * content".
   */
  skipLabel?: string;
  /** Called with the layout as it becomes another one. */
  onLayoutChange?: (layout: AppShellLayout) => void;
  /** The content. */
  children?: Snippet;
}

/**
 * The navigation of the application: a rail beside the content, with its words beside the icons
 * on a wide screen, or the bottom row of a phone's dock.
 */
export interface AppShellNavProps extends Omit<SvelteHTMLElements["nav"], "children" | "pinned"> {
  /** The content. */
  children?: Snippet;
  /** The content of its pinned slot. */
  pinned?: Snippet;
}

/**
 * One place of the application, a link (`href`) or a button (`onSelect`): in AppShellNav, or one
 * action in AppShellActions. Its `icon`, or in a rail a `picture` over its name: what plays, who
 * is here.
 */
export interface AppShellNavItemProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "value"
    | "label"
    | "note"
    | "badge"
    | "dot"
    | "href"
    | "current"
    | "separated"
    | "onSelect"
    | "picture"
    | "icon"
  > {
  /** What `onSelect` and `folded` call it. Default: its `label`. */
  value?: string;
  /** Its name, always in sight. */
  label: string;
  /**
   * A few words more, at the end of a wide rail; elsewhere only a screen reader reads them. Say
   * here what its dot means.
   */
  note?: string;
  /** How many are waiting, after its name: 99+ past 99, nothing for 0. */
  badge?: number;
  /** Whether its icon has a dot: something is new. */
  dot?: boolean;
  /**
   * Where it leads: it is a link then. One that leads off the site opens in a new tab, and says
   * so with an arrow after its name.
   */
  href?: string;
  /** Whether it is where the reader is. */
  current?: boolean;
  /** Whether a group begins with it, in a rail. */
  separated?: boolean;
  onSelect?: (value: string) => void;
  /** The content of its picture slot. */
  picture?: Snippet;
  /** The content of its icon slot. */
  icon?: Snippet;
}

/**
 * The row over everything but the navigation. A phone has none: a page there draws its own, which
 * scrolls with it.
 */
export interface AppShellBarProps extends Omit<SvelteHTMLElements["header"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * The places of a page, such as its sources: a column beside the content, or one row over it. On
 * a phone the row is written in the content, under the title of the page (in AppShellMain): it
 * stays at the top as the page goes on, and steps aside with the dock. The current one is kept in
 * view.
 */
export interface AppShellIndexProps
  extends Omit<
    SvelteHTMLElements["nav"],
    "children" | "presentation" | "expandLabel" | "onExpand" | "end"
  > {
  /**
   * `auto` is a column where the window has room for one, and a row elsewhere; `row` is a row in
   * every window. A phone has a row either way.
   */
  presentation?: "auto" | "row";
  /** The name of the button that shows them all. Default: "Show all". */
  expandLabel?: string;
  onExpand?: () => void;
  /** The content. */
  children?: Snippet;
  /** The content of its end slot. */
  end?: Snippet;
}

/** Some of the places under one name, which shows in a column. */
export interface AppShellIndexGroupProps
  extends Omit<SvelteHTMLElements["div"], "children" | "label"> {
  /** The name of the group. */
  label?: string;
  /** The content. */
  children?: Snippet;
}

/** One place of the page: a button. */
export interface AppShellIndexItemProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "value"
    | "label"
    | "note"
    | "tail"
    | "action"
    | "current"
    | "onSelect"
    | "onAction"
    | "icon"
  > {
  /** What `onSelect` calls it. Default: its `label`. */
  value?: string;
  /** Its name. */
  label: string;
  /** Smaller words under its name in a column, and after it in a row. */
  note?: string;
  /** A word or a number after its name. */
  tail?: string;
  /**
   * What is to be done about it (“Sign in”), in place of `tail`: a button of its own in a column,
   * plain words in a row.
   */
  action?: string;
  /** Whether it is the one that shows. */
  current?: boolean;
  onSelect?: (value: string) => void;
  onAction?: (value: string) => void;
  /** The content of its icon slot. */
  icon?: Snippet;
}

/**
 * The content. What scrolls in it ends clear of the dock and of a notice, and of the window's
 * safe areas.
 */
export interface AppShellMainProps extends Omit<SvelteHTMLElements["main"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * What opens beside the content, or over it. It takes the whole content where there is no room
 * for both. Name it with `label`: what it covers is out of reach until it closes. The row at its
 * top holds the way back (`onBack`) and the `bar`; without either there is none.
 */
export interface AppShellPaneProps
  extends Omit<
    SvelteHTMLElements["section"],
    "children" | "open" | "kind" | "level" | "label" | "backLabel" | "flush" | "onBack" | "bar"
  > {
  /** Whether it is open: its owner closes it. */
  open?: boolean;
  /**
   * `read` stands beside a list, which is as narrow as it can be; `look` and `side` lie over the
   * end of the content, wide and narrow, up to the gap between two of its lanes; `stay` is a
   * column that is always there, in a window with room for it; `page` takes the place of the
   * content and leaves the column of its places in reach; `full` lies over all but the navigation
   * and the dock, and on a phone over the dock too: with AppShellActions of its own, a book, its
   * bar and the dock come back over the text as the reader scrolls up.
   */
  kind?: "read" | "look" | "side" | "stay" | "page" | "full";
  /**
   * 2 for one that opens over another; over a `full` one it leaves that one's bar in sight, and
   * the tabs right under it.
   */
  level?: 1 | 2;
  /** What it is called: the title of what it shows. */
  label: string;
  /** Where its back button leads, in a few characters. Default: "Back". */
  backLabel?: string;
  /** What is in it reaches its top and its bottom, with no room kept there: a picture, a game. */
  flush?: boolean;
  onBack?: () => void;
  /** The content of its bar slot. */
  bar?: Snippet;
  /** The content. */
  children?: Snippet;
}

/**
 * What stays at the bottom of the window: the player. A phone's lies over its navigation, and all
 * of it steps aside as the reader scrolls down; a finger that pulls it up asks for all of it
 * (`onExpand`), as a button in it should. `onPull` says how that pull goes, for what is to come
 * up with the finger: its `state` (`move`, `release`, `cancel`), its `progress` from 0 to 1,
 * where letting go opens it, and its `distance` in pixels.
 */
export interface AppShellDockProps
  extends Omit<
    SvelteHTMLElements["section"],
    "children" | "player" | "onExpand" | "onPull" | "child"
  > {
  /** Whether there is something to play: a phone has no player until then. */
  player?: boolean;
  onExpand?: () => void;
  onPull?: (detail: AppShellDockPull) => void;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * What can be done with what is open: it takes the place of a phone's navigation while it is on
 * the page, and shows nowhere else. Over a `full` pane it comes and goes with the pane's bar;
 * `showDock()` brings both.
 */
export interface AppShellActionsProps
  extends Omit<SvelteHTMLElements["section"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
