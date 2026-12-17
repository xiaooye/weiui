"use client";
import type { CommandPaletteRecent } from "@weiui/core";
import { matchSorter } from "match-sorter";
import { forwardRef, type ReactNode, useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { useFocusTrap } from "../../headless";
import { useCommandPalette } from "../../headless/components/CommandPalette/use-command-palette";
import { useDiagnosticRef } from "../../headless/hooks/use-diagnostics";
import { useOutsidePress } from "../../headless/hooks/use-outside-press";
import { useOverlayLayer } from "../../headless/hooks/use-overlay-layer";
import { warnUnnamedOverlay } from "../../headless/utils/diagnostics";
import { domProps } from "../../headless/utils/dom-props";
import { mergeRefs } from "../../headless/utils/merge-refs";
import { cn } from "../../utils/cn";
import { Portal } from "../Portal";
import { Spinner } from "../Spinner";

export interface CommandItem {
  id: string;
  label: string;
  group?: string;
  shortcut?: string;
  disabled?: boolean;
  icon?: ReactNode;
  onSelect?: () => void;
}

export interface CommandPaletteProps {
  /** Commands shown in the palette. Items may include `group`, `shortcut`, and `onSelect`. */
  items: CommandItem[];
  /** Controlled open state. Pair with `onOpenChange`. */
  open?: boolean;
  /** Called when the palette is opened or closed. */
  onOpenChange?: (open: boolean) => void;
  /** Placeholder text for the search input. */
  placeholder?: string;
  /** Text shown when the query yields no matches. */
  emptyText?: string;
  /** Custom node to render in place of `emptyText`. */
  emptyState?: ReactNode;
  /** Additional CSS classes merged onto the palette root. */
  className?: string;
  /** Accessible name for the dialog. */
  label?: string;
  /** Persistent identifier for recent-items storage. */
  id?: string;
  /** When true, show a spinner inside the list and announce "Loading…". */
  loading?: boolean;
  /** Label announced to screen readers while `loading` is true. @default "Loading…" */
  loadingLabel?: string;
}

function readRecent(storageKey: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}

function writeRecent(storageKey: string, ids: readonly string[]) {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(storageKey, JSON.stringify(ids.slice(0, 5)));
  } catch {
    // no-op
  }
}

/** Where the palette of `id` keeps its recent commands: this browser's storage. */
function recentStorage(id: string | undefined): CommandPaletteRecent | undefined {
  if (!id) return undefined;
  const storageKey = `wui-cp-recent-${id}`;
  return { read: () => readRecent(storageKey), write: (ids) => writeRecent(storageKey, ids) };
}

/** Fuzzy search: ranked by match-sorter over `label` (first) and `group`. */
function rankCommands(items: readonly CommandItem[], query: string): CommandItem[] {
  return matchSorter(items, query, {
    keys: ["label", "group"],
    threshold: matchSorter.rankings.CONTAINS,
  });
}

export const CommandPalette = forwardRef<HTMLDialogElement, CommandPaletteProps>(
  (
    {
      items,
      open: controlledOpen,
      onOpenChange,
      placeholder = "Type a command or search...",
      emptyText = "No results found.",
      emptyState,
      className,
      label,
      id: paletteId,
      loading = false,
      loadingLabel = "Loading…",
    },
    ref,
  ) => {
    const controller = useCommandPalette<CommandItem>({
      items,
      open: controlledOpen,
      onOpenChange,
      onSelect: (item) => item.onSelect?.(),
      filter: rankCommands,
      recent: recentStorage(paletteId),
      loading,
      label,
    });
    const isOpen = controller.isOpen();
    const inputRef = useRef<HTMLInputElement>(null);
    const dialogRef = useRef<HTMLDialogElement>(null);
    // The forwarded ref reaches the dialog itself.
    const setDialogRef = useMemo(() => mergeRefs<HTMLDialogElement>(dialogRef, ref), [ref]);
    // Without a `label`, Core names the dialog "Command palette", which says nothing of this one.
    const checkedRef = useDiagnosticRef<HTMLDialogElement>(() => {
      if (label === undefined || label === "") warnUnnamedOverlay("CommandPalette");
    }, setDialogRef);
    const previousFocusRef = useRef<HTMLElement | null>(null);

    // Focus trap keeps Tab inside the dialog
    useFocusTrap(dialogRef, isOpen);

    // Where focus was, before the palette opens and `showModal()` moves it in.
    useLayoutEffect(() => {
      if (isOpen) previousFocusRef.current = document.activeElement as HTMLElement | null;
    }, [isOpen]);
    // A modal `<dialog>` in the top layer where the browser has it, under its own ::backdrop;
    // otherwise through a portal, inside the overlay. The page does not scroll.
    const { native } = useOverlayLayer(dialogRef, isOpen, {
      modal: true,
      lockScroll: true,
      onDismiss: () => controller.close(),
    });
    // In the top layer, a press on the backdrop around it closes it, as one on the overlay does.
    const backdrop = useMemo(() => ({ interactOutside: () => controller.close() }), [controller]);
    useOutsidePress(dialogRef, backdrop, isOpen && native);

    useEffect(() => {
      if (isOpen) {
        controller.opened();
        requestAnimationFrame(() => inputRef.current?.focus());
      } else if (previousFocusRef.current) {
        previousFocusRef.current.focus();
        previousFocusRef.current = null;
      }
    }, [isOpen, controller]);

    if (!isOpen) return null;

    const groups = controller.getGroups();

    function renderItem(item: CommandItem, index: number) {
      return (
        // The input keeps focus and points at the highlighted command: an item takes no focus.
        <div
          key={item.id}
          {...domProps(controller.getItemProps(index))}
          className="wui-command__item"
        >
          {item.icon && (
            <span className="wui-command__item-icon" aria-hidden="true">
              {item.icon}
            </span>
          )}
          <span className="wui-command__item-label">{item.label}</span>
          {item.shortcut && <span className="wui-command__item-shortcut">{item.shortcut}</span>}
        </div>
      );
    }

    const palette = (
      <dialog
        ref={checkedRef}
        {...domProps(controller.getContentProps())}
        className={cn("wui-command", className)}
      >
        <div className="wui-command__input-wrapper">
          <span className="wui-command__icon" aria-hidden="true">
            &#x2315;
          </span>
          <input
            ref={inputRef}
            {...domProps(controller.getInputProps(), { placeholder })}
            className="wui-command__input"
            // React names the event of each keystroke `onChange`; Core keeps what was typed.
            onChange={(event) => controller.setQuery(event.currentTarget.value)}
          />
        </div>
        <div {...domProps(controller.getListProps())} className="wui-command__list">
          {loading ? (
            <div
              {...domProps(controller.getLoadingProps())}
              className="wui-command-palette__loading"
            >
              <Spinner size="sm" label={loadingLabel} />
              <span className="wui-command-palette__loading-label" aria-hidden="true">
                {loadingLabel}
              </span>
            </div>
          ) : groups.length > 0 ? (
            groups.map((group) => (
              <div key={group.key} {...domProps(controller.getGroupProps(group))}>
                {group.label && (
                  <div
                    {...domProps(controller.getGroupLabelProps(group))}
                    className="wui-command__group-label"
                  >
                    {group.label}
                  </div>
                )}
                {group.entries.map(({ item, index }) => renderItem(item, index))}
              </div>
            ))
          ) : emptyState ? (
            emptyState
          ) : (
            <div {...domProps(controller.getEmptyProps())} className="wui-command__empty">
              {emptyText}
            </div>
          )}
        </div>
      </dialog>
    );
    if (native) return palette;
    return (
      <Portal>
        <div {...domProps(controller.getOverlayProps())} className="wui-command-overlay">
          {palette}
        </div>
      </Portal>
    );
  },
);
CommandPalette.displayName = "CommandPalette";
