// Generated from packages/core/src/blueprint/components/breadcrumb.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 53a1b2061929f2cc
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface BreadcrumbProps extends Omit<SvelteHTMLElements["nav"], "children" | "maxItems"> {
  /** At most how many items it shows; the rest are put in one item. */
  maxItems?: number;
  /** The content. */
  children?: Snippet;
}

/** A page of the trail: a link to it, or, for the current page, its name. */
export interface BreadcrumbItemProps
  extends Omit<SvelteHTMLElements["li"], "children" | "active" | "lines"> {
  /** Whether it is the current page. */
  active?: boolean;
  /** `1`: its label stays on one line, and ends in an ellipsis where there is no room for it. */
  lines?: 1;
  /** The content. */
  children?: Snippet;
}

/** What is drawn between two items: left out of the accessibility tree. */
export interface BreadcrumbSeparatorProps extends Omit<SvelteHTMLElements["span"], "children"> {
  /** The content. */
  children?: Snippet;
}

/** The item in place of those left out. */
export interface BreadcrumbEllipsisProps extends Omit<SvelteHTMLElements["li"], "children"> {}
