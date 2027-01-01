// Generated from packages/core/src/blueprint/components/app-bar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 09563ff88e22768b
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface AppBarProps
  extends Omit<
    SvelteHTMLElements["header"],
    "children" | "padding" | "position" | "color" | "child"
  > {
  /** `none`: it has no padding of its own, for content that brings its own. */
  padding?: "none";
  /** How it stays on the page as it scrolls. */
  position?: "static" | "sticky" | "fixed";
  /** Its background. */
  color?: "surface" | "primary" | "transparent";
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** Its brand. */
export interface AppBarBrandProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** Its navigation: name it with `aria-label`. */
export interface AppBarNavProps extends Omit<SvelteHTMLElements["nav"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** A page of its navigation, as a button. */
export interface AppBarLinkProps
  extends Omit<SvelteHTMLElements["button"], "children" | "active" | "child"> {
  /** Whether it is the current page. */
  active?: boolean;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** Its actions. */
export interface AppBarActionsProps extends Omit<SvelteHTMLElements["div"], "children" | "child"> {
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}
