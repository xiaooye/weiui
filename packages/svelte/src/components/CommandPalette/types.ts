// Generated from packages/core/src/blueprint/components/command-palette.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated fb90917399394a80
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
    | "query"
    | "defaultQuery"
    | "embedded"
    | "hotkey"
    | "numbered"
    | "loop"
    | "onSelect"
    | "filter"
    | "recent"
    | "loading"
    | "label"
    | "modal"
    | "placeholder"
    | "emptyText"
    | "autoFocus"
    | "closable"
    | "showStatus"
    | "loadingLabel"
    | "onInteractOutside"
    | "to"
    | "inline"
    | "onOpenChange"
    | "onQueryChange"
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
  /**
   * The owner's query, while it holds one: shown as given, and changes are only reported.
   * `bind:query`.
   */
  query?: string;
  /** What is searched for as it opens. */
  defaultQuery?: string;
  embedded?: boolean;
  /**
   * The key that opens and closes it anywhere on the page, as a command's `shortcut` is written;
   * `"none"` for none.
   */
  hotkey?: string;
  /** Alt+1 to Alt+9 run the first nine commands as they are listed, and each shows its key. */
  numbered?: boolean;
  /** The arrow keys go from the last command on to the first, and back. */
  loop?: boolean;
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
  /**
   * Focus goes to the search field as an `embedded` palette appears. One in a dialog of its own
   * always does so.
   */
  autoFocus?: boolean;
  /** A button beside the search field closes it, for a thumb. */
  closable?: boolean;
  /** A line under the list says what Enter would run, and the keys. */
  showStatus?: boolean;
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
  /** Called with the query an interaction asks for. */
  onQueryChange?: (query: string) => void;
  /** The content of its emptyState slot. */
  emptyState?: Snippet;
}
