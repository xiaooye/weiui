import type { CollectionItem } from "../collection";
import {
  isPartElement,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import {
  type LocalizedOptions,
  localizedStrings,
  type MultiSelectStrings,
  multiSelectStrings,
} from "../i18n";
import { createIds } from "../ids";
import { createStore } from "../store";
import { createItemMatcher, type ListboxFilter, labelContains } from "./combobox";
import type { DisclosureState } from "./disclosure";
import { inputPurposeAttributes } from "./input-purpose";
import { type ListboxClosedContent, stepListboxHighlight } from "./select";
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

/** An option of a multi-select: an item, with the group it is listed under. */
export interface MultiSelectOption extends CollectionItem {
  /** The heading it is listed under while the options are `grouped`. */
  group?: string;
}

/** The options of one group, as a grouped list shows them: each with its place in `getItems()`. */
export interface MultiSelectGroup<Item extends CollectionItem = CollectionItem> {
  /** Its heading; `undefined` for the options of no group, or for every option while not grouped. */
  readonly label: string | undefined;
  readonly items: readonly { readonly item: Item; readonly index: number }[];
}

const groupOf = (item: CollectionItem): string | undefined => (item as MultiSelectOption).group;

/** `items` with those of one group together, the groups in the order they first appear. */
export function inGroupOrder<Item extends CollectionItem>(items: readonly Item[]): Item[] {
  const buckets = new Map<string | undefined, Item[]>();
  for (const item of items) {
    const bucket = buckets.get(groupOf(item));
    if (bucket) bucket.push(item);
    else buckets.set(groupOf(item), [item]);
  }
  return [...buckets.values()].flat();
}

export interface MultiSelectState extends DisclosureState {
  value: readonly string[];
  /** The text typed into the list's search field. */
  inputValue: string;
  highlightedIndex: number;
}
export interface MultiSelectOptions<Item extends CollectionItem = CollectionItem>
  extends LocalizedOptions<MultiSelectStrings> {
  id: string;
  /** The control's label: the search field is named by it ("Search Frameworks"). */
  label?: Live<string | undefined>;
  /** The items to choose from. Give an accessor when the owner can change them. */
  items: Live<readonly Item[]>;
  defaultValue?: readonly string[];
  /**
   * The owner's value, for an owner that holds the state itself. While this returns a value, the
   * controller shows exactly that and changes nothing on its own: a choice only reports the value
   * it asks for, through `onValueChange`. `getState()` stays the controller's own state.
   */
  value?: () => readonly string[] | undefined;
  onValueChange?: (value: readonly string[]) => void;
  /** @remarks Called when an interaction requests opening or closing the choices. */
  onOpenChange?: (open: boolean) => void;
  /**
   * The filter that narrows the items to those the search text asks for, read each time it is
   * needed. While absent, `labelContains`; an accessor that returns nothing shows every item.
   */
  filter?: () => ListboxFilter<Item> | undefined;
  /** How many values may be chosen at most. */
  max?: Live<number | undefined>;
  /** Search text that matches no item can be offered for creating, through `onCreate`. */
  creatable?: Live<boolean>;
  /** Called with the trimmed search text to create. */
  onCreate?: (value: string) => void;
  /** Disables the whole control: the trigger, the chosen values' remove buttons, every key. */
  disabled?: Live<boolean>;
  /**
   * While true, the list shows its loading status (`getLoadingProps`) in place of its items, and
   * the keys find no item to highlight.
   */
  loading?: Live<boolean>;
  /** Whether the arrow keys wrap from the last item to the first and back. @default false */
  loop?: Live<boolean>;
  /**
   * Lists the items group by group (each item's `group`, see `MultiSelectOption`), the groups in
   * the order they first appear, each under its heading (`getGroups`); the keys walk them in that
   * order. @default false
   */
  grouped?: Live<boolean>;
  /** See `ListboxClosedContent`. @default "hidden" */
  closedContent?: ListboxClosedContent;
}
export interface MultiSelectController<Item extends CollectionItem = CollectionItem>
  extends Controller<MultiSelectState> {
  /** The items the list shows now: narrowed by the search text, none while loading. */
  getItems(): readonly Item[];
  /**
   * The items the list shows now, by group: while `grouped`, one entry for each group in order;
   * otherwise one entry, with no label, holding them all. None while no item is shown.
   */
  getGroups(): readonly MultiSelectGroup<Item>[];
  /** The chosen values: the owner's, when it holds them. */
  getValue(): readonly string[];
  isSelected(value: string): boolean;
  /** Whether every item is chosen (and there is at least one). */
  isAllSelected(): boolean;
  /** The label of the item of `value`; the value itself for a value no item has. */
  labelOf(value: string): string;
  /** Whether the search text can be offered for creating: see `creatable`. */
  canCreate(): boolean;
  open(): void;
  close(): void;
  toggle(): void;
  setOpen(open: boolean): void;
  syncOpen(open: boolean): void;
  isOpen(): boolean;
  /**
   * A press outside, as the runtime detects it (it alone can tell what is outside).
   * `onInteractOutside` is asked first; unless it prevents `event`, the list closes.
   */
  interactOutside(event?: WeiUIEvent, onInteractOutside?: (event: WeiUIEvent) => void): void;
  /** Chooses `value`, or unchooses it when chosen. A disabled item, or one past `max`, is not chosen. */
  toggleValue(value: string): void;
  removeValue(value: string): void;
  /** Unchooses the value chosen last. */
  removeLast(): void;
  /** Chooses every item (as many as `max` allows), or none when every item is chosen. */
  toggleAll(): void;
  /** Hands the search text to `onCreate`, and empties it. */
  create(): void;
  setInputValue(value: string): void;
  syncValue(value: readonly string[]): void;
  highlight(index: number): void;
  getRootProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  getContentProps(): WeiDOMProps;
  /** The search field inside the list. */
  getInputProps(): WeiDOMProps;
  getItemProps(index: number): WeiDOMProps;
  /** The option that chooses every item, or none. */
  getSelectAllProps(): WeiDOMProps;
  /** What that option says: "Select all", or "Deselect all" once every item is chosen. */
  getSelectAllText(): string;
  /** What the create option says: the search text, trimmed, as the strings table offers it. */
  getCreateText(): string;
  /** The option that creates the search text; see `canCreate`. */
  getCreateProps(): WeiDOMProps;
  /** The heading of a group of items. */
  getGroupLabelProps(): WeiDOMProps;
  /** The loading status, announced as it appears; see `loading`. */
  getLoadingProps(): WeiDOMProps;
  /** One chosen value, as the trigger shows it. */
  getValueProps(value: string): WeiDOMProps;
  /** The button that unchooses one chosen value, for pointers only. */
  getValueRemoveProps(value: string): WeiDOMProps;
}

export function createMultiSelectController<Item extends CollectionItem>(
  options: MultiSelectOptions<Item>,
): MultiSelectController<Item> {
  const ids = createIds("multi-select", options.id);
  const text = localizedStrings(multiSelectStrings, options);
  /** The search field's name: by the control's label, where it has one. */
  const searchName = () => {
    const label = live(options.label);
    return label === undefined || label === ""
      ? text.strings().search
      : text.strings().searchIn(label);
  };
  const closedContent = options.closedContent ?? "hidden";
  const match = createItemMatcher<Item>();
  const store = createStore<MultiSelectState>({
    open: false,
    value: options.defaultValue ?? [],
    inputValue: "",
    highlightedIndex: -1,
  });
  // Grouped, the items are listed group by group: kept until the owner gives other items.
  let ordered: { readonly from: readonly Item[]; readonly items: readonly Item[] } | undefined;
  const source = () => {
    const items = live(options.items);
    if (!live(options.grouped ?? false)) return items;
    if (ordered?.from !== items) ordered = { from: items, items: inGroupOrder(items) };
    return ordered.items;
  };
  const isOpen = () => store.getState().open;
  const current = () => options.value?.() ?? store.getState().value;
  const disabled = () => live(options.disabled ?? false);
  const isSelected = (value: string) => current().includes(value);
  const filter = () => (options.filter === undefined ? labelContains : options.filter());
  // What the search text matches, loading or not: whether there is anything to create.
  const matches = (inputValue = store.getState().inputValue) =>
    match(source(), inputValue, filter());
  const shown = (inputValue?: string) =>
    live(options.loading ?? false) ? [] : matches(inputValue);
  const highlighted = () => store.getState().highlightedIndex;
  const patch = (next: Partial<MultiSelectState>) => updateStore(store, next);
  const highlight = (highlightedIndex: number) => patch({ highlightedIndex });
  const syncOpen = (open: boolean) => patch({ open, highlightedIndex: open ? highlighted() : -1 });
  const setOpen = (open: boolean) => {
    if (open === isOpen()) return;
    syncOpen(open);
    options.onOpenChange?.(open);
  };
  const setValue = (value: readonly string[]) => {
    if (options.value?.() === undefined) patch({ value });
    options.onValueChange?.(value);
  };
  const toggleValue = (value: string) => {
    if (source().find((item) => item.value === value)?.disabled) return;
    const chosen = current();
    if (chosen.includes(value)) {
      setValue(chosen.filter((entry) => entry !== value));
      return;
    }
    const max = live(options.max);
    if (max !== undefined && chosen.length >= max) return;
    setValue([...chosen, value]);
  };
  // A disabled item is out of reach of "all": it is neither chosen nor unchosen by it.
  const reachable = () => source().filter((item) => !item.disabled);
  const isAllSelected = () => {
    const items = reachable();
    return items.length > 0 && items.every((item) => isSelected(item.value));
  };
  const toggleAll = () => {
    if (isAllSelected()) {
      const reached = new Set(reachable().map((item) => item.value));
      setValue(current().filter((value) => !reached.has(value)));
      return;
    }
    const every = reachable().map((item) => item.value);
    const max = live(options.max);
    // What is chosen stays; the rest come in as far as `max` allows.
    const missing = every.filter((value) => !isSelected(value));
    const room = max === undefined ? missing.length : Math.max(0, max - current().length);
    setValue([...current(), ...missing.slice(0, room)]);
  };
  const canCreate = () =>
    live(options.creatable ?? false) &&
    store.getState().inputValue.trim() !== "" &&
    matches().length === 0;
  const create = () => {
    const text = store.getState().inputValue.trim();
    if (text === "") return;
    options.onCreate?.(text);
    patch({ inputValue: "" });
  };
  const loop = () => live(options.loop ?? false);
  const move = (direction: 1 | -1) =>
    highlight(stepListboxHighlight(shown(), highlighted(), direction, loop()));
  // The trigger's keys; `typing` for the search field, where a space is text.
  const keydown = (event: WeiUIEvent, typing: boolean) => {
    if (disabled()) return;
    if (keyIs(event, "ArrowDown", "ArrowUp")) {
      prevent(event);
      setOpen(true);
      move(event.key === "ArrowDown" ? 1 : -1);
    } else if (!typing && isOpen() && keyIs(event, "Home", "End")) {
      // The first and the last option; in the search field they stay the text's own keys.
      prevent(event);
      highlight(stepListboxHighlight(shown(), -1, event.key === "Home" ? 1 : -1));
    } else if (keyIs(event, "Enter") || (!typing && keyIs(event, " "))) {
      prevent(event);
      if (isOpen()) {
        const item = shown()[highlighted()];
        if (item) toggleValue(item.value);
      } else {
        setOpen(true);
        highlight(stepListboxHighlight(shown(), -1, 1));
      }
    } else if (keyIs(event, "Escape")) {
      // Only an open list has anything to close: an Escape on a closed one is left to the page.
      if (!isOpen()) return;
      prevent(event);
      setOpen(false);
    }
    revealActive(event, activeDescendant);
  };
  // A press on a chosen value's remove button reaches the trigger it sits in: the button has
  // removed its value, and the trigger leaves the list as it is.
  const onRemoveButton = (event: WeiUIEvent) =>
    isPartElement(event.target) &&
    event.target.closest(partSelector("multi-select", "valueRemove")) !== null;
  const state = () => (isOpen() ? "open" : "closed");
  const activeDescendant = () => {
    const index = highlighted();
    return isOpen() && shown()[index] !== undefined ? ids.part("item", index) : undefined;
  };
  return {
    ...baseController(store),
    getItems: () => shown(),
    getGroups: () => {
      const items = shown();
      if (items.length === 0) return [];
      if (!live(options.grouped ?? false))
        return [{ label: undefined, items: items.map((item, index) => ({ item, index })) }];
      const groups: { label: string | undefined; items: { item: Item; index: number }[] }[] = [];
      items.forEach((item, index) => {
        const label = groupOf(item);
        const last = groups[groups.length - 1];
        if (last !== undefined && last.label === label) last.items.push({ item, index });
        else groups.push({ label, items: [{ item, index }] });
      });
      return groups;
    },
    getValue: current,
    isSelected,
    isAllSelected,
    labelOf: (value) => source().find((item) => item.value === value)?.label ?? value,
    canCreate,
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
    toggleValue,
    removeValue: (value) => setValue(current().filter((entry) => entry !== value)),
    removeLast: () => {
      if (current().length > 0) setValue(current().slice(0, -1));
    },
    toggleAll,
    create,
    setInputValue: (inputValue) => {
      const items = shown(inputValue);
      patch({
        inputValue,
        // The first match is highlighted; an empty list keeps its first place for items to come.
        highlightedIndex: items.length === 0 ? 0 : stepListboxHighlight(items, -1, 1),
      });
    },
    syncValue: (value) => patch({ value }),
    highlight,
    getRootProps: () => ({
      attributes: semanticPart("multi-select", "root", { state: state(), disabled: disabled() }),
    }),
    getTriggerProps: () => ({
      attributes: {
        ...semanticPart("multi-select", "trigger", { state: state() }),
        id: ids.part("trigger"),
        role: "combobox",
        tabindex: disabled() ? -1 : 0,
        "aria-expanded": isOpen(),
        "aria-controls":
          closedContent === "unmounted" && !isOpen() ? undefined : ids.part("content"),
        "aria-activedescendant": activeDescendant(),
        "aria-disabled": disabled() || undefined,
      },
      listeners: {
        click: (event) => {
          if (!disabled() && !onRemoveButton(event)) setOpen(!isOpen());
        },
        keydown: (event) => keydown(event, false),
      },
    }),
    getContentProps: () => ({
      attributes: {
        ...semanticPart("multi-select", "content", { state: state() }),
        id: ids.part("content"),
        role: "listbox",
        "aria-multiselectable": true,
        ...(closedContent === "hidden" ? { hidden: !isOpen() } : {}),
      },
    }),
    getInputProps: () => ({
      attributes: {
        ...inputPurposeAttributes("suggestions"),
        ...semanticPart("multi-select", "input"),
        type: "text",
        "aria-label": searchName(),
        "aria-controls": ids.part("content"),
        value: store.getState().inputValue,
        "aria-activedescendant": activeDescendant(),
      },
      listeners: {
        keydown: (event) => {
          if (disabled()) return;
          const text = store.getState().inputValue;
          if (keyIs(event, "Backspace") && text === "" && current().length > 0) {
            prevent(event);
            setValue(current().slice(0, -1));
          } else if (keyIs(event, "Enter") && canCreate()) {
            prevent(event);
            create();
          } else keydown(event, true);
        },
      },
    }),
    getItemProps: (index) => {
      const item = shown()[index];
      const itemDisabled = item?.disabled ?? false;
      const selected = item !== undefined && isSelected(item.value);
      return {
        attributes: {
          ...semanticPart("multi-select", "item", { selected }),
          // "true", not semanticPart's empty value: the attributes' value is part of the contract.
          "data-highlighted": index === highlighted() ? "" : undefined,
          "data-disabled": itemDisabled ? "" : undefined,
          id: ids.part("item", index),
          role: "option",
          "aria-selected": selected,
          "aria-disabled": itemDisabled || undefined,
        },
        listeners: {
          click: () => {
            if (item && !disabled()) toggleValue(item.value);
          },
        },
      };
    },
    getCreateText: () => text.strings().create(store.getState().inputValue.trim()),
    getSelectAllText: () =>
      isAllSelected() ? text.strings().deselectAll : text.strings().selectAll,
    getSelectAllProps: () => {
      const all = isAllSelected();
      return {
        attributes: {
          ...semanticPart("multi-select", "selectAll", { selected: all }),
          role: "option",
          "aria-selected": all,
        },
        listeners: {
          click: () => {
            if (!disabled()) toggleAll();
          },
        },
      };
    },
    getCreateProps: () => ({
      attributes: {
        ...semanticPart("multi-select", "create"),
        role: "option",
        "aria-selected": false,
      },
      listeners: {
        click: () => {
          if (!disabled()) create();
        },
      },
    }),
    getGroupLabelProps: () => ({
      attributes: { ...semanticPart("multi-select", "groupLabel"), role: "presentation" },
    }),
    getLoadingProps: () => ({
      attributes: {
        ...semanticPart("multi-select", "loading"),
        role: "status",
        "aria-live": "polite",
        "aria-atomic": "true",
      },
    }),
    getValueProps: () => ({
      attributes: semanticPart("multi-select", "value"),
    }),
    getValueRemoveProps: (value) => ({
      attributes: {
        ...semanticPart("multi-select", "valueRemove"),
        type: "button",
        "aria-label": text
          .strings()
          .remove(source().find((item) => item.value === value)?.label ?? value),
        tabindex: -1,
      },
      listeners: {
        click: () => {
          if (!disabled()) setValue(current().filter((entry) => entry !== value));
        },
      },
    }),
  };
}
