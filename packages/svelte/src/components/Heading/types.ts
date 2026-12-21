// Generated from packages/core/src/blueprint/components/heading.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 51b2374f119ed862
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** A heading of a given level, `h1` to `h6`. */
export interface HeadingProps extends Omit<SvelteHTMLElements["div"], "children" | "level"> {
  /** Its level in the page's outline. */
  level?: 1 | 2 | 3 | 4 | 5 | 6;
  /** The content. */
  children?: Snippet;
}
