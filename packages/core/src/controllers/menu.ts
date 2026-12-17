import { type CollectionItem, type CollectionStore, createCollection } from "../collection";
import {
  isPartElement,
  type PartElement,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import { createIds } from "../ids";
import { createStore } from "../store";
import type { DisclosureClosedContent, DisclosureState } from "./disclosure";
import { baseController, type Controller, keyIs, prevent } from "./shared";

export interface MenuState extends DisclosureState {
  highlightedIndex: number;
}
export interface MenuOptions {
  id: string;
  loop?: boolean;
  onOpenChange?: (open: boolean) => void;
  /**
   * What opening the menu highlights. `"none"` (the default): nothing, until a key or the pointer
   * moves the highlight. `"first"`: the first item that can be chosen — for a runtime that moves
   * focus to the highlighted item, so that the keyboard is in the menu as soon as it opens.
   */
  highlightOnOpen?: "none" | "first";
  /**
   * What a click on the trigger does. `"toggle"` (the default) opens a closed menu and closes an
   * open one. `"open"` only opens it: for a trigger that is clicked to make sure the menu is open,
   * where a press outside the content — the trigger's included — is what closes it.
   */
  triggerAction?: "toggle" | "open";
  /** How the closed content is kept out of reach; see `DisclosureClosedContent`. @default "hidden" */
  closedContent?: DisclosureClosedContent;
}
/** The kind of choice an item offers. */
export type MenuItemType = "item" | "checkbox" | "radio";
/** What the runtime says about one item as it renders it. */
export interface MenuItemOptions {
  /** @default "item" */
  type?: MenuItemType;
  /** Whether the item is out of reach. Given, it overrides the flag in the collection. */
  disabled?: boolean;
  /** Whether a checkbox or radio item is checked. */
  checked?: boolean;
  /** Called when the item is chosen — clicked, or Enter or Space pressed on it — before the menu closes. */
  onSelect?: () => void;
  /** Called with a checkbox item's new state when it is chosen, before the menu closes. */
  onCheckedChange?: (checked: boolean) => void;
}
export interface MenuController extends Controller<MenuState> {
  readonly collection: CollectionStore;
  setItems(items: readonly CollectionItem[]): void;
  open(): void;
  close(): void;
  /** Opens a closed menu, and closes an open one. */
  toggle(): void;
  setOpen(open: boolean): void;
  syncOpen(open: boolean): void;
  isOpen(): boolean;
  /**
   * A press outside the open content, as the runtime detects it (it alone can tell what is
   * outside). `onInteractOutside` is asked first; unless it prevents `event`, the menu closes.
   */
  interactOutside(event?: WeiUIEvent, onInteractOutside?: (event: WeiUIEvent) => void): void;
  highlight(index: number): void;
  move(direction: 1 | -1): void;
  getRootProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  getContentProps(): WeiDOMProps;
  /** `item`: what the runtime knows of the item it renders; see `MenuItemOptions`. */
  getItemProps(index: number, item?: MenuItemOptions): WeiDOMProps;
  /** The mark that shows a checkbox or radio item checked: decoration, hidden from assistive technology. */
  getItemIndicatorProps(checked?: boolean): WeiDOMProps;
  getSeparatorProps(): WeiDOMProps;
  /** A heading over a group of items. It is not an item: the keys pass over it. */
  getLabelProps(): WeiDOMProps;
}

/** How long a pause in typing ends a typeahead search, in milliseconds. */
const TYPEAHEAD_PAUSE = 500;

const ITEM_ROLES: Readonly<Record<MenuItemType, string>> = {
  item: "menuitem",
  checkbox: "menuitemcheckbox",
  radio: "menuitemradio",
};

/**
 * Asks the owner about `event` before acting on it: whether the owner prevented it. An event that
 * was prevented before it was asked about tells nothing about the owner, so it does not count.
 */
function ownerPrevented(
  event: WeiUIEvent,
  ask: ((event: WeiUIEvent) => void) | undefined,
): boolean {
  if (ask === undefined) return false;
  const before = event.defaultPrevented === true;
  ask(event);
  return !before && event.defaultPrevented === true;
}

/** An item as the keyboard handling reads it: an element it can click, to choose the item. */
function canClick(value: unknown): value is { click(): void } {
  return (
    typeof value === "object" &&
    value !== null &&
    "click" in value &&
    typeof value.click === "function"
  );
}

/** The text an element shows, or `undefined` for something that is not an element. */
function textOf(value: unknown): string | undefined {
  if (typeof value !== "object" || value === null || !("textContent" in value)) return undefined;
  return typeof value.textContent === "string" ? value.textContent : undefined;
}

/** A key pressed with Ctrl, Meta or Alt is a shortcut, not a letter typed. */
function isShortcut(event: WeiUIEvent): boolean {
  return (
    ("ctrlKey" in event && event.ctrlKey === true) ||
    ("metaKey" in event && event.metaKey === true) ||
    ("altKey" in event && event.altKey === true)
  );
}

/** When the event happened: the event says so in a page; elsewhere, the clock does. */
function timeOf(event: WeiUIEvent): number {
  const stamp = "timeStamp" in event ? event.timeStamp : undefined;
  return typeof stamp === "number" ? stamp : Date.now();
}

/** The items of `content`, in order. A menu nested inside it keeps its items to itself. */
function contentItems(content: PartElement): PartElement[] {
  const contentSelector = partSelector("menu", "content");
  return Array.from(content.querySelectorAll(partSelector("menu", "item"))).filter(
    (element): element is PartElement =>
      isPartElement(element) && element.closest(contentSelector) === content,
  );
}

/**
 * What each item of the content the key was pressed in reads, as the page shows it: an item's
 * label can be any content, and its text is known only once it is rendered. The mark of a checked
 * item is not part of what a user types. `undefined` for a key that does not come from a page.
 */
function shownLabels(event: WeiUIEvent): (string | undefined)[] | undefined {
  const content = event.currentTarget;
  if (!isPartElement(content)) return undefined;
  const items = contentItems(content);
  if (items.length === 0) return undefined;
  return items.map((item) => {
    let text = textOf(item);
    for (const mark of Array.from(item.querySelectorAll(partSelector("menu", "itemIndicator")))) {
      const shown = textOf(mark);
      if (text !== undefined && shown) text = text.replace(shown, "");
    }
    return text;
  });
}

/**
 * The item a typed search lands on, or -1. `labels` are lower case, `undefined` for an item that
 * cannot be chosen. A single letter — or one letter typed again and again — moves on from the
 * current item, so that typing it once more reaches the next item that starts with it; a longer
 * search may stay where it is.
 */
function findLabel(
  labels: readonly (string | undefined)[],
  search: string,
  current: number,
): number {
  const first = search.charAt(0);
  const query = search.split("").every((character) => character === first) ? first : search;
  const count = labels.length;
  const skip = query.length === 1 || current < 0 ? 1 : 0;
  for (let offset = skip; offset < count + skip; offset += 1) {
    const index = (current + offset + count) % count;
    if (labels[index]?.startsWith(query)) return index;
  }
  return -1;
}

export function createMenuController(options: MenuOptions): MenuController {
  const ids = createIds("menu", options.id);
  const collection = createCollection();
  const store = createStore<MenuState>({ open: false, highlightedIndex: -1 });
  const closedContent = options.closedContent ?? "hidden";
  const isOpen = () => store.getState().open;
  const state = () => (isOpen() ? "open" : "closed");
  /** The first or the last item that can be chosen, or -1. */
  const edge = (which: "first" | "last") =>
    which === "first"
      ? collection.nextEnabled(-1, 1)
      : collection.nextEnabled(collection.items.length, -1);
  const syncOpen = (open: boolean) =>
    store.setState({ open, highlightedIndex: open ? store.getState().highlightedIndex : -1 });
  /** `from`: the item an opening highlights, when the way it was opened says. */
  const setOpen = (open: boolean, from?: "first" | "last") => {
    if (open === isOpen()) return;
    const onOpen = from ?? (options.highlightOnOpen === "first" ? "first" : undefined);
    store.setState({
      open,
      highlightedIndex: !open ? -1 : onOpen ? edge(onOpen) : store.getState().highlightedIndex,
    });
    options.onOpenChange?.(open);
  };
  const highlight = (highlightedIndex: number) => {
    // The pointer reports the same item over and over: only a change is news.
    if (highlightedIndex !== store.getState().highlightedIndex)
      store.setState({ ...store.getState(), highlightedIndex });
  };
  const move = (direction: 1 | -1) => {
    const current = store.getState().highlightedIndex;
    // With nothing highlighted, up starts from the end, as down starts from the beginning.
    highlight(
      current < 0 && direction === -1 ? edge("last") : collection.nextEnabled(current, direction),
    );
  };

  let search = "";
  let searchedAt = Number.NEGATIVE_INFINITY;
  const typingAhead = (event: WeiUIEvent) =>
    search !== "" && timeOf(event) - searchedAt <= TYPEAHEAD_PAUSE;
  /** A letter typed in the menu highlights the next item whose label starts with what was typed. */
  const typeahead = (event: WeiUIEvent) => {
    const key = event.key;
    if (key === undefined || key.length !== 1 || isShortcut(event)) return;
    const labels = (shownLabels(event) ?? collection.items.map((item) => item.label)).map(
      (label, index) =>
        collection.items[index]?.disabled ? undefined : label?.trim().toLocaleLowerCase(),
    );
    if (labels.length === 0) return;
    prevent(event);
    const continuing = typingAhead(event);
    // A space is part of a label once a search is under way; it does not start one.
    if (key === " " && !continuing) return;
    search = (continuing ? search : "") + key.toLocaleLowerCase();
    searchedAt = timeOf(event);
    const found = findLabel(labels, search, store.getState().highlightedIndex);
    if (found >= 0) highlight(found);
  };
  const keydown = (event: WeiUIEvent) => {
    if (keyIs(event, "ArrowDown")) {
      prevent(event);
      move(1);
    } else if (keyIs(event, "ArrowUp")) {
      prevent(event);
      move(-1);
    } else if (keyIs(event, "Home")) {
      prevent(event);
      highlight(edge("first"));
    } else if (keyIs(event, "End")) {
      prevent(event);
      highlight(edge("last"));
    } else if (keyIs(event, "Escape")) {
      prevent(event);
      setOpen(false);
    } else typeahead(event);
  };

  return {
    ...baseController(store),
    collection,
    setItems: (items) => collection.setItems(items),
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!isOpen()),
    setOpen: (open) => setOpen(open),
    syncOpen,
    isOpen,
    interactOutside: (event = {}, onInteractOutside) => {
      if (!isOpen() || ownerPrevented(event, onInteractOutside)) return;
      setOpen(false);
    },
    highlight,
    move,
    getRootProps: () => ({
      attributes: semanticPart("menu", "root", { state: state() }),
    }),
    getTriggerProps: () => ({
      attributes: {
        ...semanticPart("menu", "trigger", { state: state() }),
        id: ids.part("trigger"),
        type: "button",
        "aria-haspopup": "menu",
        "aria-expanded": isOpen(),
        // Content that is not rendered while closed is named only once it is there.
        "aria-controls":
          closedContent === "unmounted" && !isOpen() ? undefined : ids.part("content"),
      },
      listeners: {
        click: () => setOpen(options.triggerAction === "open" || !isOpen()),
        keydown: (event) => {
          if (!keyIs(event, "ArrowDown", "ArrowUp")) return;
          prevent(event);
          const direction = event.key === "ArrowDown" ? 1 : -1;
          if (isOpen()) move(direction);
          else setOpen(true, direction === 1 ? "first" : "last");
        },
      },
    }),
    getContentProps: () => ({
      attributes: {
        ...semanticPart("menu", "content", { state: state() }),
        id: ids.part("content"),
        role: "menu",
        "aria-labelledby": ids.part("trigger"),
        ...(closedContent === "unmounted"
          ? {}
          : closedContent === "inert"
            ? { inert: !isOpen() }
            : { hidden: !isOpen() }),
        tabindex: -1,
      },
      listeners: { keydown },
    }),
    getItemProps: (index, item = {}) => {
      const disabled = item.disabled ?? collection.items[index]?.disabled ?? false;
      const highlighted = store.getState().highlightedIndex === index;
      const type = item.type ?? "item";
      const checkable = type !== "item";
      const checked = item.checked ?? false;
      const choose = () => {
        if (disabled) return;
        item.onSelect?.();
        if (type === "checkbox") item.onCheckedChange?.(!checked);
        setOpen(false);
      };
      return {
        attributes: {
          ...semanticPart("menu", "item", {
            disabled,
            highlighted,
            state: checkable ? (checked ? "checked" : "unchecked") : undefined,
          }),
          id: ids.part("item", index),
          role: ITEM_ROLES[type],
          tabindex: highlighted ? 0 : -1,
          "aria-disabled": disabled || undefined,
          ...(checkable
            ? { "aria-checked": checked, "data-checked": checked ? "" : undefined }
            : {}),
        },
        listeners: {
          pointermove: () => {
            if (!disabled) highlight(index);
          },
          click: choose,
          keydown: (event) => {
            if (disabled) return;
            // A space typed into a search under way is part of the search, not a choice.
            if (!keyIs(event, "Enter") && !(keyIs(event, " ") && !typingAhead(event))) return;
            prevent(event);
            const element = event.currentTarget;
            // Chosen by a click, so that the item's own click handling, the owner's included, runs
            // as it does for the pointer.
            if (canClick(element)) element.click();
            else choose();
          },
        },
      };
    },
    getItemIndicatorProps: (checked = false) => ({
      attributes: {
        ...semanticPart("menu", "itemIndicator", { state: checked ? "checked" : "unchecked" }),
        "aria-hidden": true,
      },
    }),
    getSeparatorProps: () => ({
      attributes: { ...semanticPart("menu", "separator"), role: "separator" },
    }),
    getLabelProps: () => ({
      attributes: { ...semanticPart("menu", "label"), role: "presentation" },
    }),
  };
}
