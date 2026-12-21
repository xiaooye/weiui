// Generated from packages/core/src/blueprint/components/avatar-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 418ffc2c438501ab
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface AvatarGroupProps extends Omit<SvelteHTMLElements["div"], "children" | "max"> {
  /** At most how many it shows. */
  max?: number;
  /** The content. */
  children?: Snippet;
}
