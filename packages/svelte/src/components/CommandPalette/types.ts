// Generated from packages/core/src/blueprint/components/command-palette.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 86229a4b6c1a42ef
import type { CommandPaletteFilter, CommandPaletteItem, CommandPaletteRecent } from "@weiui/core";
import type { Snippet } from "svelte";
import type { SvelteHTMLElements } from "svelte/elements";

/**
 * The palette: a modal dialog, shown while open, that Ctrl/⌘+K anywhere on the page opens and
 * closes.
 */
export interface CommandPaletteProps
  extends Omit<
    SvelteHTMLElements["dialog"],
    | "children"
    | "id"
    | "items"
    | "open"
    | "onSelect"
    | "filter"
    | "recent"
    | "loading"
    | "label"
    | "modal"
    | "placeholder"
    | "emptyText"
    | "loadingLabel"
    | "onInteractOutside"
    | "to"
    | "inline"
    | "onOpenChange"
    | "emptyState"
  > {
  /** The ID its parts' IDs are derived from. Generated when absent. */
  id?: string;
  items: readonly CommandPaletteItem<string>[];
  /**
   * The owner's open, while it holds one: shown as given, and changes are only reported.
   * `bind:open`.
   */
  open?: boolean;
  /** A command was chosen: by a press, Enter, or its shortcut. */
  onSelect?: (item: CommandPaletteItem<string>) => void;
  /**
   * The search, read each time it is needed (Core imports no library: a fuzzy ranking comes in
   * here). While there is none, `commandContains` narrows the list without reordering it.
   */
  filter?: CommandPaletteFilter<CommandPaletteItem<string>>;
  /** Where recent commands are kept. While there is none, no command is remembered. */
  recent?: CommandPaletteRecent;
  /** While true, the list shows its loading status (`getLoadingProps`) and no command. */
  loading?: boolean;
  /** The dialog's accessible name. */
  label?: string;
  /**
   * Whether the palette is modal, as a dialog is: the content says so in `aria-modal`, and the
   * runtime keeps the page behind from scrolling and focus inside. Not modal, the page behind
   * stays usable; Escape and a press outside still close it.
   */
  modal?: boolean;
  /** What the empty search field reads. Default: the strings table's. */
  placeholder?: string;
  /** What the list reads when no command matches. Default: the strings table's. */
  emptyText?: string;
  /** What it says while `loading`. Default: the strings table's. */
  loadingLabel?: string;
  /**
   * Called when a press lands outside the palette. Call `event.preventDefault()` to keep it open.
   */
  onInteractOutside?: (event: MouseEvent) => void;
  /**
   * Where the open content is rendered (a CSS selector) where the browser has no top layer for
   * it. In the top layer it is rendered where it is written.
   */
  to?: string;
  /** Render the open content where it is written instead of moving it to `to`. */
  inline?: boolean;
  /** Called with the open an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** The content of its emptyState slot. */
  emptyState?: Snippet;
}
