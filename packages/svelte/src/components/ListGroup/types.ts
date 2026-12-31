// Generated from packages/core/src/blueprint/components/list-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 6bc959bb4ebd8f04
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * Items that belong together, under a name, on one raised surface: the settings of one thing,
 * each a ListItem with its `value`, `checked`, `href` or an action in `trailing`. In an
 * AppShellPane, a surface already, it draws none.
 */
export interface ListGroupProps
  extends Omit<SvelteHTMLElements["div"], "children" | "id" | "label" | "arrived" | "description"> {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The name over the items, theirs for a screen reader too; the `label` slot can stand in for it
   * (a Heading). A snippet can stand in for the text.
   */
  label?: string | Snippet;
  /**
   * The reader came for this group, from a link or a list of them: it is scrolled to the top of
   * the view and its label marked for a moment, each time this turns true.
   */
  arrived?: boolean;
  /**
   * What is said of them, under the items: what the settings do. The `description` slot can stand
   * in for it. A snippet can stand in for the text.
   */
  description?: string | Snippet;
  /** The content. */
  children?: Snippet;
}
