// Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 5566875f241c8566
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface SidebarProps
  extends Omit<
    SvelteHTMLElements["aside"],
    "children" | "id" | "collapsed" | "defaultCollapsed" | "onCollapsedChange" | "child"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The owner's collapsed, while it holds one: shown as given, and changes are only reported.
   * `bind:collapsed`.
   */
  collapsed?: boolean;
  /** The collapsed at first, while it holds its own state. */
  defaultCollapsed?: boolean;
  /** Called with the collapsed an interaction asks for. */
  onCollapsedChange?: (collapsed: boolean) => void;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface SidebarHeaderProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface SidebarContentProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

export interface SidebarFooterProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** The button that narrows and widens the sidebar: named "Toggle sidebar". */
export interface SidebarTriggerProps extends Omit<SvelteHTMLElements["button"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** An item: a button named by its label, which stays its name while collapsed. */
export interface SidebarItemProps
  extends Omit<SvelteHTMLElements["button"], "children" | "active" | "tooltip" | "icon" | "child"> {
  /** The current page's item: `aria-current`. */
  active?: boolean;
  /** Its name while the sidebar is collapsed. Default: its label's text. */
  tooltip?: string;
  /** The content of its icon slot. */
  icon?: Snippet;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** A group of items, labelled by the SidebarGroupLabel inside it. */
export interface SidebarGroupProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** A heading over a group of items. Inside a SidebarGroup, it names the group. */
export interface SidebarGroupLabelProps
  extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
