// Generated from packages/core/src/blueprint/components/timeline.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 392c1f8faa9d0a61
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** Events in order, each a `TimelineItem`. */
export interface TimelineProps
  extends Omit<SvelteHTMLElements["ol"], "children" | "mode" | "child"> {
  /**
   * Where the content sits: after the dots (`default`, `left`), before them (`right`), or
   * alternating.
   */
  mode?: "default" | "alternate" | "left" | "right";
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/**
 * One event: its title, a description and a time (props or slots of those names); a `dot` slot
 * replaces the dot.
 */
export interface TimelineItemProps
  extends Omit<
    SvelteHTMLElements["li"],
    "children" | "title" | "description" | "time" | "color" | "dot"
  > {
  /** Its title; the `title` slot can stand in for it. A snippet can stand in for the text. */
  title?: string | Snippet;
  /** Text under the title. A snippet can stand in for the text. */
  description?: string | Snippet;
  /** When it happened. A snippet can stand in for the text. */
  time?: string | Snippet;
  /** The colour of its dot. */
  color?: "default" | "primary" | "success" | "warning" | "destructive" | "info";
  /** The content of its dot slot. */
  dot?: Snippet;
  /** The content. */
  children?: Snippet;
}
