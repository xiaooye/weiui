import {
  type CommandPaletteController,
  type CommandPaletteFilter,
  type CommandPaletteItem,
  type CommandPaletteRecent,
  createCommandPaletteController,
} from "@weiui/core";
import { useEffect } from "react";
import { useLocalizedOptions } from "../../../provider/config";
import { useCoreController, useLatest } from "../../hooks/use-core-controller";
import { useOwnerHeldDiagnostics } from "../../hooks/use-diagnostics";
import { useEnvironment } from "../../hooks/use-environment";
import { useId } from "../../hooks/use-id";

export interface UseCommandPaletteOptions<Item extends CommandPaletteItem> {
  /** The palette's ID; its parts' IDs are derived from it. Generated when absent. */
  id?: string;
  items: readonly Item[];
  /** Whether the palette is open, when the owner holds that. */
  open?: boolean;
  /** Called with the open state an interaction asks for. */
  onOpenChange?: (open: boolean) => void;
  /** What is searched for, when the owner holds that. */
  query?: string;
  /** What is searched for as it opens. */
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /** Stands where it is written, instead of in a dialog of its own. */
  embedded?: boolean;
  /** The key that opens and closes it anywhere on the page; "none" for none. @default "mod+k" */
  hotkey?: string;
  /** Alt+1 to Alt+9 run the first nine commands as they are listed, and each shows its key. */
  numbered?: boolean;
  /** The arrow keys go from the last command on to the first, and back. */
  loop?: boolean;
  /** Called with the command a press, Enter or its shortcut chose. */
  onSelect?: (item: Item) => void;
  /** The search; Core's `commandContains` while absent. */
  filter?: CommandPaletteFilter<Item>;
  /** Where recent commands are kept; none are remembered while absent. */
  recent?: CommandPaletteRecent;
  /** The list shows its loading status in place of commands. */
  loading?: boolean;
  /** The dialog's accessible name. */
  label?: string;
  /**
   * Whether it is modal: the page behind is inert and does not scroll, and focus stays inside.
   * Not modal, the page behind stays usable. @default true
   */
  modal?: boolean;
}

/**
 * Core's command palette, bound to the calling component: the component renders again when the
 * palette changes, and the controller always reads the options of the latest render. While the
 * component is mounted, the page's key presses reach the palette for its shortcuts.
 */
export function useCommandPalette<Item extends CommandPaletteItem>(
  options: UseCommandPaletteOptions<Item>,
): CommandPaletteController<Item> {
  const generatedId = useId("command-palette");
  const latest = useLatest(options);
  useOwnerHeldDiagnostics("CommandPalette", options, [["open", "onOpenChange"]]);
  const text = useLocalizedOptions("commandPalette");
  // ⌘K on Apple platforms, Ctrl+K elsewhere: either, until the client has hydrated.
  const platform = useLatest(useEnvironment("platform"));
  const [controller] = useCoreController(() =>
    createCommandPaletteController<Item>({
      ...text,
      id: options.id ?? generatedId,
      items: () => latest.current.items,
      open: () => latest.current.open,
      onOpenChange: (next) => latest.current.onOpenChange?.(next),
      query: () => latest.current.query,
      defaultQuery: options.defaultQuery,
      onQueryChange: (next) => latest.current.onQueryChange?.(next),
      embedded: () => latest.current.embedded ?? false,
      hotkey: () => latest.current.hotkey,
      numbered: () => latest.current.numbered ?? false,
      loop: () => latest.current.loop ?? false,
      onSelect: (item) => latest.current.onSelect?.(item),
      filter: () => latest.current.filter,
      recent: () => latest.current.recent,
      loading: () => latest.current.loading ?? false,
      label: () => latest.current.label,
      modal: () => latest.current.modal ?? true,
      platform: () => platform.current,
      // Every press outside is reported from the page, by `useOutsidePress`.
      outsideInteraction: "reported",
    }),
  );
  useEffect(() => {
    // Core decides what a key does; listening on the page is React's part.
    const keydown = (event: KeyboardEvent) => controller.shortcutKeydown(event);
    document.addEventListener("keydown", keydown);
    return () => document.removeEventListener("keydown", keydown);
  }, [controller]);
  return controller;
}
