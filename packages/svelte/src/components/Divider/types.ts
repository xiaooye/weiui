// Generated from packages/core/src/blueprint/components/divider.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 3b8ac5504a0f26c1
import type { SvelteHTMLElements } from "svelte/elements";

/** A rule between two pieces of content. */
export interface DividerProps extends Omit<SvelteHTMLElements["hr"], "children" | "orientation"> {
  /** The axis it is drawn along. */
  orientation?: "horizontal" | "vertical";
}
