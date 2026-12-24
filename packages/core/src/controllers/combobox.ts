import { type CollectionItem, type CollectionStore, createCollection } from "../collection";
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../dom";
import { createHiddenFormControl } from "../form";
import {
  type ComboboxStrings,
  comboboxStrings,
  type LocalizedOptions,
  localizedStrings,
} from "../i18n";
import { createIds } from "../ids";
import { createStore } from "../store";
import { inputPurposeAttributes } from "./input-purpose";
import {
  type ListboxContentOptions,
  listboxName,
  type SelectOptions,
  type SelectState,
  sameCollectionItems,
  stepListboxHighlight,
} from "./select";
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

export interface ComboboxState extends SelectState {
  inputValue: string;
}
/** Whether `item` is among those the text `inputValue` asks for. */
export type ListboxFilter<Item extends CollectionItem = CollectionItem> = (
  inputValue: string,
  item: Item,
) => boolean;
export interface ComboboxOptions extends SelectOptions, LocalizedOptions<ComboboxStrings> {
  /** The text at first. While absent, the label of the item chosen at first, if any. */
  defaultInputValue?: string;
  onInputValueChange?: (value: string) => void;
  /** The component its parts belong to, for a combobox by another name. @default "combobox" */
  component?: string;
  /**
   * The owner's text, for an owner that holds it itself. While this returns a value, the input
   * shows exactly that, and typing only reports the text it asks for, through
   * `onInputValueChange`.
   */
  inputValue?: () => string | undefined;
  /**
   * The items, for an owner that holds them: read whenever they are needed, in place of the
   * collection `setItems` fills.
   */
  items?: Live<readonly CollectionItem[]>;
  /**
   * The filter that narrows the items to those the text asks for, read each time it is needed
   * (`labelContains` is the usual one). While there is none, every item is shown.
   */
  filter?: () => ListboxFilter | undefined;
  /** Open as the input takes focus. @default false */
  openOnFocus?: Live<boolean>;
  /**
   * As the text changes, highlight the first item it leaves, so that Enter takes the best match.
   * While the list is empty, its first place stays highlighted for the items still to come.
   * Without it, typing leaves nothing highlighted. @default false
   */
  autoHighlight?: Live<boolean>;
  /** Enter, with no item highlighted, takes the text itself as the value. @default false */
  allowCustomValue?: Live<boolean>;
  /** Disables the whole control: the input, and every key and press. */
  disabled?: Live<boolean>;
  /**
   * While true, the list shows its loading status (`getLoadingProps`) in place of its items, and
   * the keys find no item to highlight.
   */
  loading?: Live<boolean>;
}
export interface ComboboxController extends Controller<ComboboxState> {
  readonly collection: CollectionStore;
  setItems(items: readonly CollectionItem[]): void;
  /**
   * See `SelectController.syncItems`. The first items it is given also seed the text with the label
   * of the value chosen at first, while the owner holds no text and none was given (2026-12-17).
   */
  syncItems(items: readonly CollectionItem[]): void;
  /** The items the list shows now: the owner's or the collection's, narrowed by the filter. */
  getItems(): readonly CollectionItem[];
  /** Where the item of `value` is among the items shown; -1 when it is not there. */
  indexOf(value: string): number;
  /** The item of the chosen value, among all the items. */
  getSelectedItem(): CollectionItem | undefined;
  open(): void;
  close(): void;
  toggle(): void;
  setOpen(open: boolean): void;
  syncOpen(open: boolean): void;
  /** Whether the list is open: the owner's value, when it holds one. */
  isOpen(): boolean;
  /** See `SelectController.interactOutside`. */
  interactOutside(event?: WeiUIEvent, onInteractOutside?: (event: WeiUIEvent) => void): void;
  select(value: string): void;
  syncValue(value: string): void;
  setInputValue(value: string): void;
  syncInputValue(value: string): void;
  highlight(index: number): void;
  /** Whether there is text to clear, in a control that is not disabled. */
  canClear(): boolean;
  /** Empties the text and the value. */
  clear(): void;
  getRootProps(): WeiDOMProps;
  getInputProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  getContentProps(content?: ListboxContentOptions): WeiDOMProps;
  getItemProps(index: number): WeiDOMProps;
  /** The button that clears the text, for pointers only: the keyboard edits the text itself. */
  getClearTriggerProps(label?: string): WeiDOMProps;
  /** What the list shows when nothing matches. */
  getEmptyProps(): WeiDOMProps;
  /** The loading status, announced as it appears; see `loading`. */
  getLoadingProps(): WeiDOMProps;
  getHiddenInputProps(name?: string, required?: boolean, disabled?: boolean): WeiDOMProps;
}

/** The usual filter: the item's label contains the text, case aside. */
export function labelContains(inputValue: string, item: CollectionItem): boolean {
  return item.label.toLocaleLowerCase().includes(inputValue.toLocaleLowerCase());
}

/**
 * A filtering that remembers its last answer: asked again about the same items, text and filter,
 * it gives back the same list without filtering anew. A list's parts each ask for the items as
 * they render, and must not filter the whole list each time.
 */
export function createItemMatcher<Item extends CollectionItem>(): (
  items: readonly Item[],
  inputValue: string,
  filter: ListboxFilter<Item> | undefined,
) => readonly Item[] {
  let last:
    | { items: readonly Item[]; inputValue: string; filter?: ListboxFilter<Item> }
    | undefined;
  let matched: readonly Item[] = [];
  return (items, inputValue, filter) => {
    if (last?.items === items && last.inputValue === inputValue && last.filter === filter)
      return matched;
    matched = filter === undefined ? items : items.filter((item) => filter(inputValue, item));
    last = { items, inputValue, filter };
    return matched;
  };
}

export function createComboboxController(options: ComboboxOptions): ComboboxController {
  const component = options.component ?? "combobox";
  const ids = createIds(component, options.id);
  const text = localizedStrings(comboboxStrings, options);
  const collection = createCollection();
  const closedContent = options.closedContent ?? "hidden";
  const match = createItemMatcher<CollectionItem>();
  const source = () => (options.items === undefined ? collection.items : live(options.items));
  const store = createStore<ComboboxState>({
    open: false,
    value: options.defaultValue ?? "",
    inputValue:
      options.defaultInputValue ??
      source().find((item) => item.value === (options.value?.() ?? options.defaultValue ?? ""))
        ?.label ??
      "",
    highlightedIndex: -1,
  });
  // A key that opened the list before it had items: the step it asked for, still to be taken.
  let pendingStep: 1 | -1 | undefined;
  const ownsOpen = () => options.open?.() !== undefined;
  const isOpen = () => options.open?.() ?? store.getState().open;
  const currentValue = () => options.value?.() ?? store.getState().value;
  const currentInput = () => options.inputValue?.() ?? store.getState().inputValue;
  const disabled = () => live(options.disabled ?? false);
  const shown = (inputValue = currentInput()) =>
    live(options.loading ?? false) ? [] : match(source(), inputValue, options.filter?.());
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
  const setOpen = (open: boolean) => {
    if (open === isOpen()) return;
    if (!open) closeQuietly();
    else if (!ownsOpen()) syncOpen(true);
    options.onOpenChange?.(open);
  };
  const syncValue = (value: string) => {
    if (value !== store.getState().value) store.setState({ ...store.getState(), value });
  };
  const syncInputValue = (inputValue: string) => {
    if (inputValue !== store.getState().inputValue)
      store.setState({ ...store.getState(), inputValue });
  };
  /*
   * The text shows the label of the value chosen at first, known only once the items are: the
   * first items `syncItems` is given write it into the text, once, while the owner holds no text
   * and none was given at first (added 2026-12-17).
   */
  let seeded = options.defaultInputValue !== undefined;
  const seedInput = () => {
    if (seeded || collection.items.length === 0) return;
    seeded = true;
    if (options.inputValue?.() !== undefined || store.getState().inputValue !== "") return;
    const chosen = source().find((item) => item.value === currentValue());
    if (chosen !== undefined) syncInputValue(chosen.label);
  };
  // Where the highlight starts as the text becomes `inputValue`.
  const startFor = (inputValue: string) => {
    if (!live(options.autoHighlight ?? false)) return -1;
    const items = shown(inputValue);
    return items.length === 0 ? 0 : stepListboxHighlight(items, -1, 1);
  };
  const setInputValue = (inputValue: string) => {
    if (options.inputValue?.() === undefined) syncInputValue(inputValue);
    if (!ownsOpen()) syncOpen(true);
    store.setState({ ...store.getState(), highlightedIndex: startFor(inputValue) });
    pendingStep = undefined;
    options.onInputValueChange?.(inputValue);
    options.onOpenChange?.(true);
  };
  const select = (value: string) => {
    const item = source().find((entry) => entry.value === value);
    const inputValue = item?.label ?? currentInput();
    const changed = value !== currentValue();
    if (options.value?.() === undefined) syncValue(value);
    if (options.inputValue?.() === undefined) syncInputValue(inputValue);
    closeQuietly();
    if (changed) options.onValueChange?.(value);
    options.onInputValueChange?.(inputValue);
    options.onOpenChange?.(false);
  };
  // The text itself becomes the value: a value no item has.
  const commitInput = () => {
    const value = currentInput();
    const changed = value !== currentValue();
    if (options.value?.() === undefined) syncValue(value);
    setOpen(false);
    if (changed) options.onValueChange?.(value);
  };
  const clear = () => {
    const hadText = currentInput() !== "";
    const hadValue = currentValue() !== "";
    if (options.inputValue?.() === undefined) syncInputValue("");
    if (options.value?.() === undefined) syncValue("");
    if (hadText) options.onInputValueChange?.("");
    if (hadValue) options.onValueChange?.("");
  };
  const move = (direction: 1 | -1) => {
    const items = shown();
    highlight(stepListboxHighlight(items, highlighted(), direction, live(options.loop ?? true)));
    if (items.length === 0) pendingStep = direction;
  };
  const keydown = (event: WeiUIEvent) => {
    if (disabled()) return;
    if (keyIs(event, "ArrowDown", "ArrowUp")) {
      prevent(event);
      setOpen(true);
      move(event.key === "ArrowDown" ? 1 : -1);
    } else if (keyIs(event, "Enter")) {
      const item = shown()[highlighted()];
      if (item && !item.disabled) {
        prevent(event);
        select(item.value);
      } else if (live(options.allowCustomValue ?? false) && currentInput() !== "") {
        prevent(event);
        commitInput();
      }
    } else if (keyIs(event, "Escape")) {
      // Only an open list has anything to close: an Escape on a closed one is left to the page.
      if (!isOpen()) return;
      prevent(event);
      setOpen(false);
    } else if (keyIs(event, "Tab")) {
      // Tab takes focus out of the field, where the list has nothing more to offer: it closes,
      // rather than stay open over what comes next. Focus moves on as usual.
      if (isOpen()) setOpen(false);
    }
    // A key that goes on to change the text brings the open list back to its first option.
    const before = currentInput();
    const first = () => (isOpen() && currentInput() !== before ? ids.part("item", 0) : undefined);
    revealActive(event, () => activeDescendant() ?? first());
  };
  const state = () => (isOpen() ? "open" : "closed");
  const controls = () =>
    closedContent === "unmounted" && !isOpen() ? undefined : ids.part("content");
  const activeDescendant = () => {
    const index = highlighted();
    return isOpen() && shown()[index] !== undefined ? ids.part("item", index) : undefined;
  };
  return {
    ...baseController(store),
    collection,
    setItems: (items) => collection.setItems(items),
    syncItems: (items) => {
      if (sameCollectionItems(collection.items, items)) return;
      const kept = shown()[store.getState().highlightedIndex]?.value;
      collection.setItems(items);
      const now = shown();
      let index = kept === undefined ? -1 : now.findIndex((item) => item.value === kept);
      if (index < 0 && pendingStep !== undefined && isOpen())
        index = stepListboxHighlight(now, -1, pendingStep);
      if (items.length > 0) pendingStep = undefined;
      // A new state object even when the highlight stays put: the items changed.
      store.setState({ ...store.getState(), highlightedIndex: index });
      seedInput();
    },
    getItems: () => shown(),
    indexOf: (value) => shown().findIndex((item) => item.value === value),
    getSelectedItem: () => source().find((item) => item.value === currentValue()),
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
    setInputValue,
    syncInputValue,
    highlight,
    canClear: () => !disabled() && currentInput() !== "",
    clear,
    getRootProps: () => ({
      attributes: semanticPart(component, "root", { state: state(), disabled: disabled() }),
    }),
    getInputProps: () => ({
      attributes: {
        ...inputPurposeAttributes("suggestions"),
        ...semanticPart(component, "input", { state: state() }),
        id: ids.part("input"),
        role: "combobox",
        "aria-autocomplete": "list",
        "aria-expanded": isOpen(),
        "aria-controls": controls(),
        "aria-activedescendant": activeDescendant(),
        value: currentInput(),
        // Written only when the controller is told, so a runtime's own `disabled` is not cleared.
        ...(options.disabled === undefined ? {} : { disabled: disabled() }),
      },
      listeners: {
        keydown,
        ...(options.openOnFocus === undefined
          ? {}
          : {
              focus: () => {
                if (!disabled() && live(options.openOnFocus ?? false)) setOpen(true);
              },
            }),
      },
    }),
    getTriggerProps: () => ({
      attributes: {
        ...semanticPart(component, "trigger", { state: state() }),
        type: "button",
        "aria-label": text.strings().toggle,
      },
      listeners: {
        click: () => {
          if (!disabled()) setOpen(!isOpen());
        },
      },
    }),
    getContentProps: (content = {}) => ({
      attributes: {
        ...semanticPart(component, "content", { state: state() }),
        id: ids.part("content"),
        role: "listbox",
        ...(closedContent === "hidden" ? { hidden: !isOpen() } : {}),
        ...listboxName(content, ids.part("input")),
      },
    }),
    getItemProps: (index) => {
      const item = shown()[index];
      const itemDisabled = item?.disabled ?? false;
      const selected = item !== undefined && item.value === currentValue();
      const isHighlighted = index === highlighted();
      return {
        attributes: {
          ...semanticPart(component, "item", {
            disabled: itemDisabled,
            selected,
            highlighted: isHighlighted,
          }),
          id: ids.part("item", index),
          role: "option",
          "aria-selected": selected,
          "aria-disabled": itemDisabled || undefined,
        },
        listeners: {
          // A press on an option takes no focus from the field, as the combobox pattern has it:
          // the field keeps focus and the keys, and points at the options.
          mousedown: prevent,
          pointermove: () => {
            if (!itemDisabled) highlight(index);
          },
          click: () => {
            if (item && !itemDisabled && !disabled()) select(item.value);
          },
        },
      };
    },
    getClearTriggerProps: (label) => ({
      attributes: {
        ...semanticPart(component, "clearTrigger"),
        type: "button",
        "aria-label": label ?? text.strings().clear,
        tabindex: -1,
      },
      listeners: {
        click: () => {
          if (!disabled()) clear();
        },
      },
    }),
    getEmptyProps: () => ({
      attributes: { ...semanticPart(component, "empty"), role: "presentation" },
    }),
    getLoadingProps: () => ({
      // A status rendered empty, its words written after (see `createLiveText`): a region that
      // arrives already holding them is never read.
      attributes: {
        ...semanticPart(component, "loading"),
        role: "status",
        "aria-live": "polite",
        "aria-atomic": "true",
      },
    }),
    getHiddenInputProps: (name, required = false, disabled = false) =>
      createHiddenFormControl({
        component,
        name,
        value: currentValue(),
        required,
        disabled,
      }),
  };
}
