// Generated from packages/core/src/blueprint/components/list-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated dbddc90ea69e84b1
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Items that belong together, under a name, on one raised surface. In an AppShellPane, a surface
 * already, it draws none.
 */
export interface ListGroupProps
  extends Omit<SvelteHTMLElements["div"], "children" | "id" | "label"> {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The name over the items, theirs for a screen reader too; the `label` slot can stand in for it
   * (a Heading). A snippet can stand in for the text.
   */
  label?: string | Snippet;
  /** The content. */
  children?: Snippet;
}
