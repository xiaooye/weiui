// Generated from packages/core/src/blueprint/components/empty-state.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 29a4f5a83426bef7
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * What a view shows while it has nothing in it: a title, a description, and what to do next (the
 * `action` slot); an `icon` and an `illustration` slot above.
 */
export interface EmptyStateProps
  extends Omit<
    SvelteHTMLElements["div"],
    | "children"
    | "title"
    | "description"
    | "size"
    | "orientation"
    | "illustration"
    | "icon"
    | "action"
  > {
  /** Its heading. */
  title: string;
  /** Text under the title. */
  description?: string;
  /** Its scale. */
  size?: "sm" | "md" | "lg";
  /** Whether the pieces stack or sit side by side. */
  orientation?: "vertical" | "horizontal";
  /** The content of its illustration slot. */
  illustration?: Snippet;
  /** The content of its icon slot. */
  icon?: Snippet;
  /** The content of its action slot. */
  action?: Snippet;
}
