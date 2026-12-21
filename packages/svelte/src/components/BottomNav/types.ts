// Generated from packages/core/src/blueprint/components/bottom-nav.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 764d90516952bad6
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface BottomNavProps
  extends Omit<
    SvelteHTMLElements["nav"],
    "children" | "showLabels" | "value" | "defaultValue" | "onValueChange" | "child"
  > {
  /** When the items show their labels. */
  showLabels?: "always" | "active" | "never";
  /** The value of the current page's item. `bind:value`. */
  value?: string;
  /** The value at first, while it holds its own state. */
  defaultValue?: string;
  /** Called with the value an interaction asks for. */
  onValueChange?: (value: string) => void;
  /** The content. */
  children?: Snippet;
  /**
   * Renders the consumer's own element in place of the part's, given the part's props to spread
   * on it.
   */
  child?: Snippet<[{ props: Record<string, unknown> }]>;
}

/** A page: a button named by its label, its icon and badge drawn only. */
export interface BottomNavItemProps
  extends Omit<
    SvelteHTMLElements["button"],
    "children" | "label" | "value" | "active" | "icon" | "badge"
  > {
  /** Its name. */
  label: string;
  /** Which page it is. */
  value?: string;
  /** Whether it is the current page. Default: whether its value is the nav's. */
  active?: boolean;
  /** The content of its icon slot. */
  icon?: Snippet;
  /** The content of its badge slot. */
  badge?: Snippet;
}
