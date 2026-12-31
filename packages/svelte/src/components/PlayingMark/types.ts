// Generated from packages/core/src/blueprint/components/playing-mark.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated f2eaeef616db11f9
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Three bars that say this one plays, and stand while it is paused. A drawing alone: the item it
 * is on says so with its `current`.
 */
export interface PlayingMarkProps extends Omit<SvelteHTMLElements["span"], "children" | "paused"> {
  /** Whether it stands still. */
  paused?: boolean;
}
