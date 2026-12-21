// Generated from packages/core/src/blueprint/components/sidebar-submenu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated ce9c829bbbe763ca
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

export interface SidebarSubMenuProps
  extends Omit<
    SvelteHTMLElements["div"],
    "children" | "id" | "open" | "defaultOpen" | "label" | "onOpenChange" | "icon"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported.
   * `bind:open`.
   */
  open?: boolean;
  /** The open at first, while it holds its own state. */
  defaultOpen?: boolean;
  /** Its button's label; the `label` slot can stand in. A snippet can stand in for the text. */
  label?: string | Snippet;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content of its icon slot. */
  icon?: Snippet;
  /** The content. */
  children?: Snippet;
}
