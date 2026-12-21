// Generated from packages/core/src/blueprint/components/code.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 26d8bb3a295718c5
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/** Code: inline, or as a block of its own. */
export interface CodeProps extends Omit<SvelteHTMLElements["code"], "children" | "inline"> {
  /** Inline in the text; off, a block (`pre`) of its own. */
  inline?: boolean;
  /** The content. */
  children?: Snippet;
}
