import { type CollectionItem, type CollectionStore, createCollection } from "../collection";
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createHiddenFormControl } from "../form";
import { createIds } from "../ids";
import { createStore } from "../store";
import type { DisclosureState } from "./disclosure";
import {
  baseController,
  type Controller,
  focusPressed,
  keyIs,
  type Live,
  live,
  ownerPrevented,
  prevent,
  revealActive,
  updateStore,
} from "./shared";

export interface SelectState extends DisclosureState {
  value: string;
  highlightedIndex: number;
}
/**
 * How a closed list is kept out of reach. `"hidden"` sets the `hidden` attribute on it.
 * `"unmounted"` is for a runtime that does not render a closed list at all: the list carries no
 * `hidden`, and the parts name it in `aria-controls` only while it is open, so that they never
 * point at an element that is not there.
 */
export type ListboxClosedContent = "hidden" | "unmounted";
/**
 * What names the listbox: what names its control — the field's label, or the control's own
 * `aria-label` — and never the control itself. A listbox `aria-labelledby` its combobox would be
 * named by the combobox's value (an embedded control gives its value to a name it is part of).
 * Read it from the control with `labelOf`. Without either, the listbox is labelled by its control.
 */
export interface ListboxContentOptions {
  /** The IDs of the elements that label the control. */
  labelledBy?: string;
  /** The control's `aria-label`, when nothing labels it by reference. */
  label?: string;
}
/** The listbox's name attributes for `content`, or its control's ID when nothing better is known. */
export function listboxName(
  content: ListboxContentOptions,
  control: string,
): { "aria-labelledby"?: string; "aria-label"?: string } {
  if (content.labelledBy) return { "aria-labelledby": content.labelledBy };
  if (content.label) return { "aria-label": content.label };
  return { "aria-labelledby": control };
}
export interface SelectOptions {
  id: string;
  /** @remarks Initial selected value when selection is managed internally. */
  defaultValue?: string;
  /**
   * The owner's value, for an owner that holds the state itself. While this returns a value, the
   * controller shows exactly that and changes nothing on its own: a choice only reports the value
   * it asks for, through `onValueChange`. `getState()` stays the controller's own state.
   */
  value?: () => string | undefined;
  /** @remarks Called with the value an interaction selects. */
  onValueChange?: (value: string) => void;
  /**
   * Whether the list is open, for an owner that holds that itself. While this returns a value,
   * opening and closing only report what they ask for, through `onOpenChange`.
   */
  open?: () => boolean | undefined;
  /** @remarks Called when an interaction requests opening or closing the choices. */
  onOpenChange?: (open: boolean) => void;
  /** See `ListboxClosedContent`. @default "hidden" */
  closedContent?: ListboxClosedContent;
  /** Whether the arrow keys wrap from the last item to the first and back. @default true */
  loop?: Live<boolean>;
}
export interface SelectController extends Controller<SelectState> {
  readonly collection: CollectionStore;
  setItems(items: readonly CollectionItem[]): void;
  /**
   * The items as the runtime has just rendered them, for a runtime that learns them from its own
   * rendering (React's children). Unlike `setItems`: subscribers hear of a change; a highlighted
   * item stays highlighted wherever it has moved; and an open list with nothing highlighted, as it
   * opened before these items came, highlights the chosen one now, or the one the key that opened
   * it goes to from there.
   */
  syncItems(items: readonly CollectionItem[]): void;
  /** Where the item of `value` is in the collection; -1 when it is not there. */
  indexOf(value: string): number;
  /** The item of the chosen value, as far as the collection knows it. */
  getSelectedItem(): CollectionItem | undefined;
  open(): void;
  close(): void;
  toggle(): void;
  setOpen(open: boolean): void;
  syncOpen(open: boolean): void;
  /** Whether the list is open: the owner's value, when it holds one. */
  isOpen(): boolean;
  /**
   * A press outside, as the runtime detects it (it alone can tell what is outside).
   * `onInteractOutside` is asked first; unless it prevents `event`, the list closes.
   */
  interactOutside(event?: WeiUIEvent, onInteractOutside?: (event: WeiUIEvent) => void): void;
  select(value: string): void;
  syncValue(value: string): void;
  highlight(index: number): void;
  getRootProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  getContentProps(content?: ListboxContentOptions): WeiDOMProps;
  getItemProps(index: number): WeiDOMProps;
  getHiddenInputProps(name?: string, required?: boolean, disabled?: boolean): WeiDOMProps;
}

/**
 * Where a step in `direction` takes the highlight from `from`, passing over disabled items. From
 * nowhere (`from` outside the list) a step forward lands on the first item and a step back on the
 * last. At an end the highlight wraps around when `loop`, and stays where it is otherwise. -1 when
 * no item can be highlighted.
 */
export function stepListboxHighlight(
  items: readonly CollectionItem[],
  from: number,
  direction: 1 | -1,
  loop = true,
): number {
  const nothingHighlighted = from < 0 || from >= items.length;
  if (loop || nothingHighlighted) return createCollection(items).nextEnabled(from, direction);
  // Without wrapping around: the next enabled item ahead, or the highlight stays where it is.
  const enabled = (index: number) => items[index] !== undefined && !items[index]?.disabled;
  for (let index = from + direction; index >= 0 && index < items.length; index += direction)
    if (enabled(index)) return index;
  return enabled(from) ? from : -1;
}

/** Whether two lists name the same items, in the same order. */
export function sameCollectionItems(
  left: readonly CollectionItem[],
  right: readonly CollectionItem[],
): boolean {
  return (
    left.length === right.length &&
    left.every((item, index) => {
      const other = right[index];
      return (
        other !== undefined &&
        item.value === other.value &&
        item.label === other.label &&
        (item.disabled ?? false) === (other.disabled ?? false)
      );
    })
  );
}

export function createSelectController(options: SelectOptions): SelectController {
  const ids = createIds("select", options.id);
  const collection = createCollection();
  const closedContent = options.closedContent ?? "hidden";
  const store = createStore<SelectState>({
    open: false,
    value: options.defaultValue ?? "",
    highlightedIndex: -1,
  });
  // A key that opened the list before it had items: the step it asked for, still to be taken.
  let pendingStep: 1 | -1 | undefined;
  // Whether the highlight is what a letter typed on the closed trigger found: the list opens there.
  let typed = false;
  // The element last used, kept so that a list whose items come late can still be scrolled.
  let usedFrom: unknown;
  const ownsOpen = () => options.open?.() !== undefined;
  const isOpen = () => options.open?.() ?? store.getState().open;
  const current = () => options.value?.() ?? store.getState().value;
  // An owner can close the list without a word to the controller: a list it holds closed shows
  // no highlight, whatever the controller last had.
  const highlighted = () =>
    options.open !== undefined && !isOpen() ? -1 : store.getState().highlightedIndex;
  const syncOpen = (open: boolean) =>
    updateStore(store, { open, highlightedIndex: open ? store.getState().highlightedIndex : -1 });
  const highlight = (highlightedIndex: number) => {
    pendingStep = undefined;
    // The pointer reports the same item over and over: only a change is news.
    updateStore(store, { highlightedIndex });
  };
  // Closing, without a word to the owner yet: what the controller holds itself, it changes.
  const closeQuietly = () => {
    pendingStep = undefined;
    if (ownsOpen()) highlight(-1);
    else syncOpen(false);
  };
  // Where the chosen item is, when it can be highlighted; -1 otherwise.
  const chosen = () =>
    collection.items.findIndex((item) => !item.disabled && item.value === current());
  const setOpen = (open: boolean) => {
    if (open === isOpen()) return;
    if (!open) closeQuietly();
    else {
      // The list opens at what is chosen. (A list its owner closed without a word still has the
      // highlight it had then.)
      if ((ownsOpen() && !typed) || store.getState().highlightedIndex < 0) highlight(chosen());
      typed = false;
      if (!ownsOpen()) syncOpen(true);
    }
    options.onOpenChange?.(open);
  };
  const syncValue = (value: string) => {
    if (value !== store.getState().value) store.setState({ ...store.getState(), value });
  };
  const step = (from: number, direction: 1 | -1) =>
    stepListboxHighlight(collection.items, from, direction, live(options.loop ?? true));
  const move = (direction: 1 | -1) => {
    // From where `setOpen` put the highlight, though the list's owner may not have opened it yet.
    highlight(step(store.getState().highlightedIndex, direction));
    if (collection.items.length === 0) pendingStep = direction;
  };
  const select = (value: string) => {
    const changed = value !== current();
    if (options.value?.() === undefined) syncValue(value);
    closeQuietly();
    if (changed) options.onValueChange?.(value);
    options.onOpenChange?.(false);
  };
  const reveal = (event: WeiUIEvent) => {
    usedFrom = event.currentTarget;
    revealActive(event, activeDescendant);
  };
  const keydown = (event: WeiUIEvent) => {
    if (keyIs(event, "ArrowDown", "ArrowUp")) {
      prevent(event);
      if (!isOpen()) setOpen(true);
      move(event.key === "ArrowDown" ? 1 : -1);
    } else if (keyIs(event, "Home", "End") && isOpen()) {
      prevent(event);
      highlight(stepListboxHighlight(collection.items, -1, event.key === "Home" ? 1 : -1));
    } else if (keyIs(event, "Enter", " ") && isOpen()) {
      prevent(event);
      const item = collection.items[highlighted()];
      if (item && !item.disabled) select(item.value);
    } else if (keyIs(event, "Escape")) {
      // Only an open list has anything to close: an Escape on a closed one is left to the page.
      if (!isOpen()) return;
      prevent(event);
      setOpen(false);
    } else if (event.key?.length === 1) {
      const found = collection.findByPrefix(event.key, store.getState().highlightedIndex);
      if (found >= 0) {
        highlight(found);
        typed = !isOpen();
      }
    }
    reveal(event);
  };
  const state = () => (isOpen() ? "open" : "closed");
  const controls = () =>
    closedContent === "unmounted" && !isOpen() ? undefined : ids.part("content");
  const activeDescendant = () => {
    const index = highlighted();
    return isOpen() && collection.items[index] !== undefined ? ids.part("item", index) : undefined;
  };
  return {
    ...baseController(store),
    collection,
    setItems: (items) => collection.setItems(items),
    syncItems: (items) => {
      const before = collection.items;
      if (sameCollectionItems(before, items)) return;
      const kept = before[store.getState().highlightedIndex]?.value;
      collection.setItems(items);
      let index = kept === undefined ? -1 : items.findIndex((item) => item.value === kept);
      if (kept === undefined && isOpen()) {
        // With no highlight yet, the list starts now: at what is chosen, or a key's step on.
        index = chosen();
        if (pendingStep !== undefined) index = step(index, pendingStep);
        // It opened empty, so nothing has scrolled it there: it is scrolled now.
        if (before.length === 0) reveal({ currentTarget: usedFrom });
      }
      if (items.length > 0) pendingStep = undefined;
      // A new state object even when the highlight stays put: the items changed.
      store.setState({ ...store.getState(), highlightedIndex: index });
    },
    indexOf: (value) => collection.items.findIndex((item) => item.value === value),
    getSelectedItem: () => collection.items.find((item) => item.value === current()),
    open: () => setOpen(true),
    close: () => setOpen(false),
    toggle: () => setOpen(!isOpen()),
    setOpen,
    syncOpen,
    isOpen,
    interactOutside: (event = {}, onInteractOutside) => {
      if (!isOpen() || ownerPrevented(event, onInteractOutside)) return;
      setOpen(false);
    },
    select,
    syncValue,
    highlight,
    getRootProps: () => ({
      attributes: semanticPart("select", "root", { state: state() }),
    }),
    getTriggerProps: () => ({
      attributes: {
        ...semanticPart("select", "trigger", { state: state() }),
        id: ids.part("trigger"),
        role: "combobox",
        type: "button",
        "aria-expanded": isOpen(),
        "aria-controls": controls(),
        "aria-haspopup": "listbox",
        "aria-activedescendant": activeDescendant(),
      },
      listeners: {
        // The open list takes its keys from the trigger, which keeps focus.
        click: (event) => {
          focusPressed(event);
          setOpen(!isOpen());
          reveal(event);
        },
        keydown,
      },
    }),
    getContentProps: (content = {}) => ({
      attributes: {
        ...semanticPart("select", "content", { state: state() }),
        id: ids.part("content"),
        role: "listbox",
        ...(closedContent === "hidden" ? { hidden: !isOpen() } : {}),
        ...listboxName(content, ids.part("trigger")),
        "aria-activedescendant": activeDescendant(),
      },
      listeners: { keydown },
    }),
    getItemProps: (index) => {
      const item = collection.items[index];
      const disabled = item?.disabled ?? false;
      const selected = item !== undefined && item.value === current();
      const isHighlighted = index === highlighted();
      return {
        attributes: {
          ...semanticPart("select", "item", { selected, highlighted: isHighlighted, disabled }),
          id: ids.part("item", index),
          role: "option",
          "aria-selected": selected,
          "aria-disabled": disabled || undefined,
        },
        listeners: {
          pointermove: () => {
            if (!disabled) highlight(index);
          },
          click: () => {
            if (item && !disabled) select(item.value);
          },
        },
      };
    },
    getHiddenInputProps: (name, required = false, disabled = false) =>
      createHiddenFormControl({
        component: "select",
        name,
        value: current(),
        required,
        disabled,
      }),
  };
}
