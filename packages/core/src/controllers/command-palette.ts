import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import {
  type CommandPaletteStrings,
  commandPaletteStrings,
  type LocalizedOptions,
  localizedStrings,
} from "../i18n";
import { createIds } from "../ids";
import { createStore } from "../store";
import { inputPurposeAttributes } from "./input-purpose";
import {
  baseController,
  type Controller,
  keyIs,
  type Live,
  live,
  ownerPrevented,
  prevent,
  revealActive,
  updateStore,
} from "./shared";
import { ariaKeyShortcuts, matchesShortcut, type ShortcutPlatform } from "./shortcut";

const component = "command-palette";
/** How many recent commands are remembered. */
const RECENT_LIMIT = 5;

/**
 * A command. `Icon` is what the runtime renders before its label (React's `ReactNode`, Vue's
 * `VNodeChild`; text where the runtime renders strings): hidden from assistive technology, the
 * label names the command. (`icon` added 2026-12-17.)
 */
export interface CommandPaletteItem<Icon = unknown> {
  /** @remarks Stable identifier of the command. */
  id: string;
  /** @remarks Visible and searchable name of the command. */
  label: string;
  /** Shown before its label, hidden from assistive technology. */
  icon?: Icon;
  /** The heading the command is listed under while nothing is searched for. */
  group?: string;
  /**
   * A key combination that runs it while the palette is open, as `parseShortcut` reads it:
   * `"mod+s"` (⌘ on Apple platforms, Ctrl elsewhere), `"ctrl+shift+p"`, `"cmd+s"`.
   */
  shortcut?: string;
  /** @remarks Excludes the command from activation and keyboard selection. */
  disabled?: boolean;
  /**
   * Why it is disabled: shown beside its label and said as its description. The arrow keys then
   * stop at it, so that it can be read; it still does not run.
   */
  disabledReason?: string;
  /** What running it does: called as it is chosen, before the palette's own `onSelect`. */
  onSelect?: () => void;
}

/**
 * The commands a search asks for, best first. It is asked only for a search that is not blank,
 * and may rank as well as narrow.
 */
export type CommandPaletteFilter<Item extends CommandPaletteItem = CommandPaletteItem> = (
  items: readonly Item[],
  query: string,
) => readonly Item[];

/** Where the palette keeps the IDs of the commands run last, most recent first. */
export interface CommandPaletteRecent {
  read(): readonly string[];
  write(ids: readonly string[]): void;
}

export interface CommandPaletteState {
  /** Whether the palette is open, while the owner does not hold that itself. */
  open: boolean;
  query: string;
  /** Where the highlight is among the commands shown (`getItems()`). */
  highlightedIndex: number;
  /** The IDs of the commands run last, most recent first. */
  recent: readonly string[];
}

/** One heading's commands, each with its place among all the commands shown. */
export interface CommandPaletteGroup<Item extends CommandPaletteItem = CommandPaletteItem> {
  /** Unique among the groups. */
  key: string;
  /** The heading, or `undefined` for commands that have none. */
  label: string | undefined;
  /** Whether this is the group of recent commands. */
  recent: boolean;
  entries: readonly { item: Item; index: number }[];
}

export interface CommandPaletteOptions<Item extends CommandPaletteItem = CommandPaletteItem>
  extends LocalizedOptions<CommandPaletteStrings> {
  /** The palette's ID; its parts' IDs are derived from it. */
  id: string;
  /** @remarks The commands available to search and select. */
  items: Live<readonly Item[]>;
  /** The owner's open state, for an owner that holds it: while it returns a value, that rules. */
  open?: () => boolean | undefined;
  onOpenChange?: (open: boolean) => void;
  /**
   * The owner's search, for an owner that holds it (a search box whose words go on here): while it
   * returns a value, that rules.
   */
  query?: () => string | undefined;
  /** What is searched for as it opens. @default nothing */
  defaultQuery?: string;
  onQueryChange?: (query: string) => void;
  /**
   * @remarks Stands where it is written, in a dialog that is open or in the page, instead of in a
   * dialog of its own: shown from the start, with no key of its own. Escape is left to what is
   * around it; a command chosen, and the close button, ask to close it (`onOpenChange`).
   * @default false
   */
  embedded?: Live<boolean>;
  /**
   * The key that opens and closes it anywhere on the page, as a command's `shortcut` is written;
   * `"none"` for none. @default "mod+k"
   */
  hotkey?: Live<string | undefined>;
  /**
   * Alt+1 to Alt+9 run the first nine commands as they are listed, and each shows its key.
   * @default false
   */
  numbered?: Live<boolean>;
  /** The arrow keys go from the last command on to the first, and back. @default false */
  loop?: Live<boolean>;
  /** A command was chosen: by a press, Enter, or its shortcut. */
  onSelect?: (item: Item) => void;
  /**
   * The search, read each time it is needed (Core imports no library: a fuzzy ranking comes in
   * here). While there is none, `commandContains` narrows the list without reordering it.
   */
  filter?: () => CommandPaletteFilter<Item> | undefined;
  /** Where recent commands are kept. While there is none, no command is remembered. */
  recent?: Live<CommandPaletteRecent | undefined>;
  /** While true, the list shows its loading status (`getLoadingProps`) and no command. */
  loading?: Live<boolean>;
  /** The dialog's accessible name. @default the strings table's `commandPalette.label` */
  label?: Live<string | undefined>;
  /**
   * Whether the palette is modal, as a dialog is: the content says so in `aria-modal`, and the
   * runtime keeps the page behind from scrolling and focus inside. Not modal, the page behind stays
   * usable; Escape and a press outside still close it. @default true
   */
  modal?: Live<boolean | undefined>;
  /**
   * How a press outside the palette is noticed, as a dialog's (`DialogOptions.outsideInteraction`).
   * `"overlay"`: a click on the overlay itself closes the palette. `"reported"`: the runtime
   * watches the whole page and reports every press outside the palette through
   * `interactOutside()` — the overlay's included — so the overlay listens to nothing itself, and
   * the owner, asked there, can keep the palette open. @default "overlay"
   */
  outsideInteraction?: "overlay" | "reported";
  /**
   * The platform shortcuts are matched for (`readEnvironment("platform")`): `mod` is ⌘ on
   * `"apple"`, Ctrl on `"other"`, and either while `"unknown"`. @default "unknown"
   */
  platform?: Live<ShortcutPlatform | undefined>;
}

export interface CommandPaletteController<Item extends CommandPaletteItem = CommandPaletteItem>
  extends Controller<CommandPaletteState> {
  /** Whether the palette is open: the owner's value, when it holds one. */
  isOpen(): boolean;
  /** Whether it is modal (`modal`). */
  isModal(): boolean;
  setOpen(open: boolean): void;
  open(): void;
  close(): void;
  toggle(): void;
  /**
   * The palette has just come up: the search starts blank, the first command is highlighted, and
   * the recent commands are read anew. A runtime calls it as the palette's content appears, which
   * also covers an owner that opened it without a word to the controller.
   */
  opened(): void;
  /** What is searched for: the owner's while it holds it. */
  getQuery(): string;
  setQuery(query: string): void;
  /** The key a command shows: of its place (`numbered`), else its own; `""` for none. */
  getShortcut(index: number): string;
  /** Why a command cannot be run; `""` for one that can, or that does not say. */
  getDisabledReason(index: number): string;
  /** The element that says so: it describes the command. */
  getReasonProps(index: number): WeiDOMProps;
  /** The line under the list: what Enter runs, and the keys. Nothing while nothing is listed. */
  getStatusText(): string;
  /** Whether it stands where it is written (`embedded`). */
  isEmbedded(): boolean;
  highlight(index: number): void;
  /** Runs `item`, remembers it among the recent commands, and closes. A disabled one does nothing. */
  select(item: Item): void;
  /** The commands shown, in the order they are listed and walked by the arrow keys. */
  getItems(): readonly Item[];
  /** The commands shown, under their headings: the recent ones first, while nothing is searched. */
  getGroups(): readonly CommandPaletteGroup<Item>[];
  /**
   * A key pressed anywhere on the page, for a runtime to pass on from its document-level listener.
   * Cmd/Ctrl+K opens or closes the palette; while it is open, a command's own shortcut runs it.
   */
  shortcutKeydown(event: WeiUIEvent): void;
  /**
   * A press outside the palette, as the runtime detects it (a press on the backdrop of a palette
   * in the top layer). `onInteractOutside` is asked first; unless it prevents `event`, it closes.
   */
  interactOutside(event?: WeiUIEvent, onInteractOutside?: (event: WeiUIEvent) => void): void;
  /** The backdrop: a press on it, and not on the dialog, closes. */
  getOverlayProps(): WeiDOMProps;
  /** The dialog. */
  getContentProps(): WeiDOMProps;
  /** The search field: it holds focus and points at the highlighted command. */
  getInputProps(): WeiDOMProps;
  /** The button that closes it, beside the search field. */
  getCloseProps(): WeiDOMProps;
  /** The line under the list. No live region: the field says the highlighted command itself. */
  getStatusProps(): WeiDOMProps;
  getListProps(): WeiDOMProps;
  getGroupProps(group: CommandPaletteGroup<Item>): WeiDOMProps;
  getGroupLabelProps(group: CommandPaletteGroup<Item>): WeiDOMProps;
  getItemProps(index: number): WeiDOMProps;
  /** What the list shows when nothing matches. */
  getEmptyProps(): WeiDOMProps;
  /**
   * The loading status, a polite live region; see `loading`. Render it with no content of its
   * own, and write its words with `createLiveText`: added with the list, it says them a frame later.
   */
  getLoadingProps(): WeiDOMProps;
}

/**
 * Recent commands kept in this browser's `localStorage` under `key` (the last five): what a
 * palette's `recent` takes. Read and written only when called, and nothing where there is no
 * storage (a server, a blocked one). (Added 2026-12-17.)
 */
export function storedRecent(key: string): CommandPaletteRecent {
  const storage = (): Storage | undefined => {
    try {
      return typeof localStorage === "undefined" ? undefined : localStorage;
    } catch {
      return undefined;
    }
  };
  return {
    read() {
      try {
        const parsed: unknown = JSON.parse(storage()?.getItem(key) ?? "[]");
        return Array.isArray(parsed)
          ? parsed.filter((id): id is string => typeof id === "string")
          : [];
      } catch {
        return [];
      }
    },
    write(ids) {
      try {
        storage()?.setItem(key, JSON.stringify(ids.slice(0, 5)));
      } catch {
        // A full or blocked storage keeps nothing.
      }
    },
  };
}

/** The plain search: the command's label or heading contains the text, case aside. */
export function commandContains<Item extends CommandPaletteItem>(
  items: readonly Item[],
  query: string,
): readonly Item[] {
  const needle = query.trim().toLocaleLowerCase();
  return items.filter(
    (item) =>
      item.label.toLocaleLowerCase().includes(needle) ||
      (item.group?.toLocaleLowerCase().includes(needle) ?? false),
  );
}

/** The next command from `from` that can be chosen, or says why it cannot, in `direction`; where it was when there is none. */
function stepEnabled(
  items: readonly CommandPaletteItem[],
  from: number,
  direction: 1 | -1,
  loop: boolean,
): number {
  const count = items.length;
  for (let step = 1; step < count; step++) {
    const index = from + direction * step;
    if (!loop && (index < 0 || index >= count)) break;
    const place = ((index % count) + count) % count;
    if (!items[place]?.disabled || items[place]?.disabledReason) return place;
  }
  return from;
}

/**
 * The place Alt and a digit ask for, from 0; -1 for any other key. By the key's place on the
 * keyboard: with Alt, an Apple keyboard writes another character.
 */
function placeOf(event: WeiUIEvent): number {
  const { altKey, ctrlKey, metaKey, shiftKey, code } = event as WeiUIEvent &
    Partial<Record<"altKey" | "ctrlKey" | "metaKey" | "shiftKey" | "code", unknown>>;
  if (!altKey || ctrlKey || metaKey || shiftKey) return -1;
  const digit = /^(?:Digit|Numpad)([1-9])$/.exec(String(code ?? ""))?.[1] ?? event.key;
  return /^[1-9]$/.test(digit ?? "") ? Number(digit) - 1 : -1;
}

/** Why `item` cannot be run, where it says so. */
const reasonOf = (item: CommandPaletteItem | undefined): string =>
  (item?.disabled && item.disabledReason) || "";

interface View<Item extends CommandPaletteItem> {
  items: readonly Item[];
  groups: readonly CommandPaletteGroup<Item>[];
}

export function createCommandPaletteController<Item extends CommandPaletteItem>(
  options: CommandPaletteOptions<Item>,
): CommandPaletteController<Item> {
  const ids = createIds(component, options.id);
  const text = localizedStrings(commandPaletteStrings, options);
  const store = createStore<CommandPaletteState>({
    open: false,
    query: options.defaultQuery ?? "",
    highlightedIndex: 0,
    recent: [],
  });
  const isEmbedded = () => live(options.embedded ?? false);
  const getQuery = () => options.query?.() ?? store.getState().query;
  const ownsOpen = () => options.open?.() !== undefined;
  const isOpen = () => options.open?.() ?? (isEmbedded() || store.getState().open);
  const loading = () => live(options.loading ?? false);
  const isModal = () => !isEmbedded() && (live(options.modal) ?? true);

  // Each part asks for the list as it renders: it is worked out once per change, not per part.
  let last:
    | {
        items: readonly Item[];
        query: string;
        filter: CommandPaletteFilter<Item> | undefined;
        recent: readonly string[];
        loading: boolean;
        recentLabel: string;
        view: View<Item>;
      }
    | undefined;
  const none: readonly Item[] = [];
  const view = (): View<Item> => {
    // A page may hand its commands over a moment after the element is there.
    const items = live(options.items) ?? none;
    const { recent } = store.getState();
    const query = getQuery();
    const filter = options.filter?.();
    const isLoading = loading();
    const recentLabel = text.strings().recent;
    if (
      last?.items === items &&
      last.query === query &&
      last.filter === filter &&
      last.recent === recent &&
      last.loading === isLoading &&
      last.recentLabel === recentLabel
    )
      return last.view;
    const next = isLoading
      ? { items: [], groups: [] }
      : arrange(items, query, filter, recent, recentLabel);
    last = { items, query, filter, recent, loading: isLoading, recentLabel, view: next };
    return next;
  };

  const setOpen = (open: boolean) => {
    if (open === isOpen()) return;
    if (!ownsOpen()) store.setState({ ...store.getState(), open });
    options.onOpenChange?.(open);
  };
  const highlight = (highlightedIndex: number) => updateStore(store, { highlightedIndex });
  const select = (item: Item) => {
    if (item.disabled) return;
    item.onSelect?.();
    options.onSelect?.(item);
    const keeper = live(options.recent);
    if (keeper !== undefined) {
      const recent = [item.id, ...store.getState().recent.filter((id) => id !== item.id)].slice(
        0,
        RECENT_LIMIT,
      );
      store.setState({ ...store.getState(), recent });
      keeper.write(recent);
    }
    setOpen(false);
  };
  const keydown = (event: WeiUIEvent) => {
    const items = view().items;
    const index = store.getState().highlightedIndex;
    if (keyIs(event, "ArrowDown", "ArrowUp")) {
      prevent(event);
      highlight(
        stepEnabled(items, index, event.key === "ArrowDown" ? 1 : -1, live(options.loop ?? false)),
      );
    } else if (keyIs(event, "Enter")) {
      prevent(event);
      const item = items[index];
      // A key that is held runs nothing more.
      if (item !== undefined && (event as { repeat?: boolean }).repeat !== true) select(item);
    } else if (keyIs(event, "Escape") && !isEmbedded()) {
      setOpen(false);
    }
    revealActive(event, highlightedId);
  };
  const highlightedId = () => {
    const item = view().items[store.getState().highlightedIndex];
    return item === undefined ? undefined : ids.part("item", item.id);
  };
  const state = () => (isOpen() ? "open" : "closed");
  const placeKey = (index: number) =>
    live(options.numbered ?? false) && index >= 0 && index < 9 ? `alt+${index + 1}` : undefined;

  return {
    ...baseController(store),
    isOpen,
    isModal,
    setOpen,
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!isOpen()),
    opened: () => {
      const { recent } = store.getState();
      const kept = live(options.recent)?.read() ?? recent;
      // Read anew, the same commands are another array: only other commands are news.
      const same = kept.length === recent.length && kept.every((id, at) => id === recent[at]);
      updateStore(store, {
        query: options.defaultQuery ?? "",
        highlightedIndex: 0,
        recent: same ? recent : kept,
      });
    },
    getQuery,
    setQuery: (query) => {
      const changed = query !== getQuery();
      updateStore(store, {
        highlightedIndex: 0,
        ...(options.query?.() === undefined ? { query } : {}),
      });
      if (changed) options.onQueryChange?.(query);
    },
    getShortcut: (index) => placeKey(index) ?? view().items[index]?.shortcut ?? "",
    getStatusText: () => {
      const item = view().items[store.getState().highlightedIndex];
      if (item === undefined) return "";
      const reason = reasonOf(item);
      return reason === "" ? text.strings().status(item.label) : `${item.label} · ${reason}`;
    },
    getDisabledReason: (index) => reasonOf(view().items[index]),
    getReasonProps: (index) => ({
      attributes: {
        ...semanticPart(component, "reason"),
        id: ids.part("reason", view().items[index]?.id ?? ""),
      },
    }),
    isEmbedded,
    highlight,
    select,
    getItems: () => view().items,
    getGroups: () => view().groups,
    shortcutKeydown: (event) => {
      const platform = live(options.platform) ?? "unknown";
      const hotkey = live(options.hotkey) || "mod+k";
      if (hotkey !== "none" && !isEmbedded() && matchesShortcut(hotkey, event, platform)) {
        prevent(event);
        setOpen(!isOpen());
        return;
      }
      // A command's own shortcut counts only while the palette is open, so that the page's
      // shortcuts are not taken over.
      if (!isOpen()) return;
      const place = placeOf(event);
      if (placeKey(place) !== undefined) {
        const placed = view().items[place];
        if (placed === undefined) return;
        prevent(event);
        select(placed);
        return;
      }
      const item = live(options.items).find(
        (entry) =>
          entry.shortcut !== undefined &&
          !entry.disabled &&
          matchesShortcut(entry.shortcut, event, platform),
      );
      if (item === undefined) return;
      prevent(event);
      select(item);
    },
    interactOutside: (event = {}, onInteractOutside) => {
      if (!isOpen() || isEmbedded() || ownerPrevented(event, onInteractOutside)) return;
      setOpen(false);
    },
    getOverlayProps: () => ({
      attributes: {
        ...semanticPart(component, "overlay", { state: state() }),
        role: "presentation",
      },
      ...(options.outsideInteraction === "reported"
        ? {}
        : {
            listeners: {
              click: (event: WeiUIEvent) => {
                if (event.target === event.currentTarget) setOpen(false);
              },
            },
          }),
    }),
    getContentProps: () => ({
      attributes: {
        ...semanticPart(component, "root", { state: state() }),
        id: ids.root,
        // Embedded, no layer opens the `<dialog>`: it is shown where it stands.
        ...(isEmbedded() ? { open: true, "data-embedded": "" } : {}),
        role: "dialog",
        "aria-label": live(options.label) || text.strings().label,
        "aria-modal": isModal() ? "true" : undefined,
      },
    }),
    getInputProps: () => ({
      attributes: {
        ...inputPurposeAttributes("suggestions"),
        ...semanticPart(component, "input"),
        id: ids.part("input"),
        role: "combobox",
        "aria-expanded": isOpen(),
        "aria-controls": ids.part("list"),
        "aria-activedescendant": highlightedId(),
        "aria-autocomplete": "list",
        value: getQuery(),
      },
      listeners: { keydown },
    }),
    getCloseProps: () => ({
      attributes: {
        ...semanticPart(component, "close"),
        type: "button",
        "aria-label": text.strings().close,
      },
      listeners: { click: () => setOpen(false) },
    }),
    getStatusProps: () => ({ attributes: semanticPart(component, "status") }),
    getListProps: () => ({
      attributes: {
        ...semanticPart(component, "list"),
        id: ids.part("list"),
        role: "listbox",
        "aria-busy": loading() || undefined,
      },
    }),
    getGroupProps: (group) => ({
      attributes: {
        ...semanticPart(component, "group"),
        role: "group",
        "aria-label": group.label,
      },
    }),
    getGroupLabelProps: () => ({ attributes: semanticPart(component, "groupLabel") }),
    getItemProps: (index) => {
      const { items } = view();
      const item = items[index];
      const disabled = item?.disabled ?? false;
      const highlighted = item !== undefined && index === store.getState().highlightedIndex;
      return {
        attributes: {
          ...semanticPart(component, "item", { disabled }),
          // "true", not semanticPart's empty value: the attribute's value is part of the contract.
          "data-highlighted": highlighted ? "" : undefined,
          id: item === undefined ? undefined : ids.part("item", item.id),
          role: "option",
          // Named by its label alone: a shortcut shown beside it is not part of its name, and is
          // said as its key shortcut instead.
          "aria-label": item?.label,
          "aria-describedby":
            item === undefined || reasonOf(item) === "" ? undefined : ids.part("reason", item.id),
          "aria-keyshortcuts":
            [placeKey(index), item?.shortcut]
              .filter((shortcut) => shortcut !== undefined)
              .map((shortcut) => ariaKeyShortcuts(shortcut, live(options.platform) ?? "unknown"))
              .join(" ") || undefined,
          // Its place in the whole list: a browser may count the commands of each heading apart.
          "aria-posinset": index + 1,
          "aria-setsize": items.length,
          // The highlighted command is the one Enter would run: that is what is announced as chosen.
          "aria-selected": highlighted,
          "aria-disabled": disabled || undefined,
        },
        listeners: {
          // A press on a command takes no focus from the search field, as the combobox pattern has
          // it: the field keeps focus and its keys (Escape among them), a disabled command's too.
          mousedown: prevent,
          click: () => {
            if (item !== undefined) select(item);
          },
        },
      };
    },
    getEmptyProps: () => ({ attributes: semanticPart(component, "empty") }),
    getLoadingProps: () => ({
      attributes: {
        ...semanticPart(component, "loading"),
        role: "status",
        "aria-live": "polite",
        "aria-atomic": "true",
      },
    }),
  };
}

/**
 * The commands to list. While nothing is searched for: the recent ones first, then the rest under
 * their headings, each heading where its first command was. A search keeps the filter's order in
 * one group without a heading, so that the headings do not undo the ranking. The arrow keys walk
 * the commands in the order they are listed.
 */
function arrange<Item extends CommandPaletteItem>(
  items: readonly Item[],
  query: string,
  filter: CommandPaletteFilter<Item> | undefined,
  recentIds: readonly string[],
  recentLabel: string,
): View<Item> {
  const blank = query.trim() === "";
  const matched = blank ? items : (filter ?? commandContains)(items, query);
  const recent = blank
    ? recentIds
        .map((id) => items.find((item) => item.id === id))
        .filter((item): item is Item => item !== undefined)
    : [];
  const recentSet = new Set(recent.map((item) => item.id));
  const buckets = new Map<string, Item[]>();
  for (const item of matched) {
    if (recentSet.has(item.id)) continue;
    const heading = blank ? (item.group ?? "") : "";
    const bucket = buckets.get(heading);
    if (bucket === undefined) buckets.set(heading, [item]);
    else bucket.push(item);
  }
  const lists: { key: string; label: string | undefined; recent: boolean; items: Item[] }[] = [];
  if (recent.length > 0)
    lists.push({ key: "recent", label: recentLabel, recent: true, items: recent });
  for (const [heading, bucket] of buckets)
    lists.push({
      key: `group:${heading}`,
      label: heading || undefined,
      recent: false,
      items: bucket,
    });
  let index = 0;
  const groups = lists.map(({ items: listed, ...group }) => ({
    ...group,
    entries: listed.map((item) => ({ item, index: index++ })),
  }));
  return { items: groups.flatMap((group) => group.entries.map((entry) => entry.item)), groups };
}
