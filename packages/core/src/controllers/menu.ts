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
import { stepListboxHighlight } from "./select";
import {
  baseController,
  type Controller,
  canClick,
  findLabel,
  isShortcut,
  keyIs,
  ownerPrevented,
  prevent,
  textOf,
  timeOf,
} from "./shared";

export interface MenuState extends DisclosureState {
  highlightedIndex: number;
}
export interface MenuOptions {
  id: string;
  /** @remarks Wraps keyboard focus from the last enabled menu item to the first and vice versa. */
  loop?: boolean;
  /**
   * The owner's open state, for an owner that holds it (added 2026-12-17). While this returns a
   * value, the menu shows exactly that: an ask to open or close only reports the state it asks
   * for, through `onOpenChange`.
   */
  open?: () => boolean | undefined;
  /** Whether it starts open, while no owner holds its state. @default false */
  defaultOpen?: boolean;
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
  /**
   * A heading over a group of items. It is not an item: the keys pass over it. Given the `key` of
   * its group, it carries the id the group is labelled by.
   */
  getLabelProps(key?: string | number): WeiDOMProps;
  /** A group of items, labelled by the label made with the same `key`. */
  getGroupProps(key: string | number): WeiDOMProps;
}

/** How long a pause in typing ends a typeahead search, in milliseconds. */
const TYPEAHEAD_PAUSE = 500;

const ITEM_ROLES: Readonly<Record<MenuItemType, string>> = {
  item: "menuitem",
  checkbox: "menuitemcheckbox",
  radio: "menuitemradio",
};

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

export function createMenuController(options: MenuOptions): MenuController {
  const ids = createIds("menu", options.id);
  const collection = createCollection();
  const store = createStore<MenuState>({
    open: options.defaultOpen ?? false,
    highlightedIndex: -1,
  });
  const closedContent = options.closedContent ?? "hidden";
  const ownsOpen = () => options.open?.() !== undefined;
  const isOpen = () => options.open?.() ?? store.getState().open;
  const state = () => (isOpen() ? "open" : "closed");
  /*
   * Open from the start is opening too: what an opening highlights waits for the items, which a
   * runtime hands over after the controller is made (an open menu's first item takes focus as
   * the page shows it, as it does on a click).
   */
  let highlightOnItems = isOpen() && options.highlightOnOpen === "first";
  /** The first or the last item that can be chosen, or -1. */
  const edge = (which: "first" | "last") =>
    which === "first" ? collection.nextEnabled(-1, 1) : collection.nextEnabled(-1, -1);
  const syncOpen = (open: boolean) =>
    store.setState({ open, highlightedIndex: open ? store.getState().highlightedIndex : -1 });
  /** `from`: the item an opening highlights, when the way it was opened says. */
  const setOpen = (open: boolean, from?: "first" | "last") => {
    if (open === isOpen()) return;
    highlightOnItems = false;
    const onOpen = from ?? (options.highlightOnOpen === "first" ? "first" : undefined);
    store.setState({
      // What the owner holds stays as the owner has it.
      open: ownsOpen() ? store.getState().open : open,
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
    highlight(
      stepListboxHighlight(
        collection.items,
        store.getState().highlightedIndex,
        direction,
        options.loop ?? true,
      ),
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
    } else if (keyIs(event, "Tab")) {
      // Not prevented: focus moves on, out of a menu that is no longer open.
      setOpen(false);
    } else typeahead(event);
  };

  return {
    ...baseController(store),
    collection,
    setItems: (items) => {
      collection.setItems(items);
      if (!highlightOnItems || !isOpen()) return;
      const first = edge("first");
      if (first < 0) return;
      highlightOnItems = false;
      if (store.getState().highlightedIndex === -1) highlight(first);
    },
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
          // The menu's one Tab stop while it is open; closing (still on the page as it fades),
          // none: Tab goes on past it.
          tabindex: highlighted && isOpen() ? 0 : -1,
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
    getLabelProps: (key) => ({
      attributes: {
        ...semanticPart("menu", "label"),
        ...(key === undefined ? {} : { id: ids.part("label", key) }),
      },
    }),
    getGroupProps: (key) => ({
      attributes: {
        ...semanticPart("menu", "group"),
        role: "group",
        "aria-labelledby": ids.part("label", key),
      },
    }),
  };
}
