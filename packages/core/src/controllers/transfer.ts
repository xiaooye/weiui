import type { CollectionItem } from "../collection";
import {
  isPartElement,
  type PartElement,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import {
  type LocalizedOptions,
  localizedStrings,
  type TransferStrings,
  transferStrings,
} from "../i18n";
import { createIds } from "../ids";
import { createStore } from "../store";
import { createItemMatcher, type ListboxFilter, labelContains } from "./combobox";
import {
  baseController,
  type Controller,
  keyIs,
  type Live,
  live,
  prevent,
  revealActive,
} from "./shared";

const component = "transfer";
const listSelector = partSelector(component, "list");
const EMPTY: readonly string[] = [];
const NO_ITEMS: readonly never[] = [];

/** One of the transfer's two lists: the items available, and the items chosen. */
export type TransferSide = "source" | "target";
/** What a move button moves: the checked items of its list, or every item that can move. */
export type TransferMove = "checked" | "all";

export interface TransferState {
  /** The values on the target side, in their order, while the owner does not hold them itself. */
  targetValues: readonly string[];
  /** The values checked in each list. */
  checked: Readonly<Record<TransferSide, readonly string[]>>;
  /** The search text of each list. */
  search: Readonly<Record<TransferSide, string>>;
  /** Where the keyboard is in each list: an index among the items it shows. */
  focused: Readonly<Record<TransferSide, number>>;
}

/** What a change of the target values leaves in each list. */
export interface TransferChangeDetails<Item extends CollectionItem = CollectionItem> {
  readonly source: Item[];
  readonly target: Item[];
}

export interface TransferOptions<Item extends CollectionItem = CollectionItem>
  extends LocalizedOptions<TransferStrings> {
  /** The transfer's ID; its parts' IDs are derived from it. */
  id: string;
  /** Every item, on either side. An item is on the target side while its value is a target value. */
  sourceItems: Live<readonly Item[]>;
  /**
   * Items that may be on the target side without being among `sourceItems`. While the transfer
   * holds its own target values and is given no `defaultTargetValues`, they start on the target side.
   */
  targetItems?: Live<readonly Item[] | undefined>;
  /** The owner's target values, for an owner that holds them: while this returns a list, it rules. */
  targetValues?: () => readonly string[] | undefined;
  /** The target values at first, while the transfer holds its own. */
  defaultTargetValues?: readonly string[];
  /** Called with the target values a move asks for, and both lists as the move leaves them. */
  onTargetValuesChange?: (values: string[], details: TransferChangeDetails<Item>) => void;
  /**
   * Whether an item is among those a list's search asks for, read each time it is needed.
   * @default labelContains
   */
  filter?: () => ListboxFilter<Item> | undefined;
  /**
   * The source list's heading, which also names its select-all box and search. @default the
   * strings table's `transfer.sourceTitle`
   */
  sourceTitle?: Live<string | undefined>;
  /** The target list's heading. @default the strings table's `transfer.targetTitle` */
  targetTitle?: Live<string | undefined>;
}

export interface TransferController<Item extends CollectionItem = CollectionItem>
  extends Controller<TransferState> {
  /** All the items of one side, in order; a search does not narrow these. */
  getAll(side: TransferSide): readonly Item[];
  /** The items one side shows: narrowed by its search. */
  getItems(side: TransferSide): readonly Item[];
  isChecked(side: TransferSide, value: string): boolean;
  /** The select-all box's state: `"mixed"` while some of the items that can move are checked. */
  getCheckedState(side: TransferSide): boolean | "mixed";
  /** How many values are checked in a list, and how many items it shows. */
  getCount(side: TransferSide): { checked: number; shown: number };
  /** Checks or unchecks an item; a disabled one stays as it is. */
  toggle(side: TransferSide, value: string): void;
  /** Checks, or unchecks, every item of a side that can move, whatever the search shows. */
  setAllChecked(side: TransferSide, checked: boolean): void;
  setSearch(side: TransferSide, search: string): void;
  focusItem(side: TransferSide, index: number): void;
  /** Whether a move button has anything to do. */
  canMove(from: TransferSide, which: TransferMove): boolean;
  /**
   * Moves items across, from `from` to the other side: the checked ones, or all. A disabled item
   * stays where it is.
   */
  move(from: TransferSide, which: TransferMove): void;
  getRootProps(): WeiDOMProps;
  /** One list's panel: its header, search and items. */
  getPanelProps(side: TransferSide): WeiDOMProps;
  getSelectAllProps(side: TransferSide): WeiDOMProps;
  getSearchProps(side: TransferSide): WeiDOMProps;
  getListProps(side: TransferSide): WeiDOMProps;
  getItemProps(side: TransferSide, index: number): WeiDOMProps;
  /** The check box drawn in an item: the item itself is what is announced and pressed. */
  getItemCheckboxProps(side: TransferSide, index: number): WeiDOMProps;
  /** The move buttons' group. */
  getControlsProps(): WeiDOMProps;
  getMoveTriggerProps(from: TransferSide, which: TransferMove): WeiDOMProps;
}

export function createTransferController<Item extends CollectionItem>(
  options: TransferOptions<Item>,
): TransferController<Item> {
  const ids = createIds(component, options.id);
  const store = createStore<TransferState>({
    targetValues:
      options.defaultTargetValues ?? live(options.targetItems)?.map((item) => item.value) ?? EMPTY,
    checked: { source: EMPTY, target: EMPTY },
    search: { source: "", target: "" },
    focused: { source: 0, target: 0 },
  });
  const targetValues = () => options.targetValues?.() ?? store.getState().targetValues;
  const text = localizedStrings(transferStrings, options);
  const title = (side: TransferSide) =>
    side === "source"
      ? live(options.sourceTitle) || text.strings().sourceTitle
      : live(options.targetTitle) || text.strings().targetTitle;
  const moveLabel = (from: TransferSide, which: TransferMove) => {
    const strings = text.strings();
    if (from === "source")
      return which === "all" ? strings.moveAllToTarget : strings.moveSelectedToTarget;
    return which === "all" ? strings.moveAllToSource : strings.moveSelectedToSource;
  };

  // Every part asks for its list as it renders: the lists are worked out once per change.
  let pooled:
    | { source: readonly Item[]; extra: readonly Item[]; pool: Map<string, Item> }
    | undefined;
  const pool = () => {
    const source = live(options.sourceItems);
    // An accessor that gives none (a runtime's prop left unset) is no extra items.
    const extra = live(options.targetItems) ?? NO_ITEMS;
    if (pooled?.source !== source || pooled.extra !== extra) {
      const map = new Map<string, Item>();
      for (const item of source) map.set(item.value, item);
      for (const item of extra) if (!map.has(item.value)) map.set(item.value, item);
      pooled = { source, extra, pool: map };
    }
    return pooled.pool;
  };
  const split = (map: Map<string, Item>, values: readonly string[]) => {
    const onTarget = new Set(values);
    return {
      source: [...map.values()].filter((item) => !onTarget.has(item.value)),
      target: values.map((value) => map.get(value)).filter((item) => item !== undefined),
    };
  };
  let sides:
    | { pool: Map<string, Item>; values: readonly string[]; lists: Record<TransferSide, Item[]> }
    | undefined;
  const lists = () => {
    const map = pool();
    const values = targetValues();
    if (sides?.pool !== map || sides.values !== values)
      sides = { pool: map, values, lists: split(map, values) };
    return sides.lists;
  };
  const matchers = { source: createItemMatcher<Item>(), target: createItemMatcher<Item>() };
  const shown = (side: TransferSide) => {
    const search = store.getState().search[side];
    return matchers[side](
      lists()[side],
      search,
      search === "" ? undefined : (options.filter?.() ?? labelContains),
    );
  };
  const checked = (side: TransferSide) => store.getState().checked[side];
  const movable = (side: TransferSide) => lists()[side].filter((item) => !item.disabled);

  const setChecked = (side: TransferSide, values: readonly string[]) =>
    store.setState({
      ...store.getState(),
      checked: { ...store.getState().checked, [side]: values },
    });
  const toggle = (side: TransferSide, value: string) => {
    const item = lists()[side].find((entry) => entry.value === value);
    if (item === undefined || item.disabled) return;
    const now = checked(side);
    setChecked(
      side,
      now.includes(value) ? now.filter((entry) => entry !== value) : [...now, value],
    );
  };
  const setAllChecked = (side: TransferSide, on: boolean) => {
    const values = new Set(checked(side));
    for (const item of movable(side)) {
      if (on) values.add(item.value);
      else values.delete(item.value);
    }
    setChecked(side, [...values]);
  };
  const commit = (next: string[]) => {
    if (options.targetValues?.() === undefined)
      store.setState({ ...store.getState(), targetValues: next });
    const after = split(pool(), next);
    options.onTargetValuesChange?.(next, { source: after.source, target: after.target });
  };
  const canMove = (from: TransferSide, which: TransferMove) =>
    which === "all" ? movable(from).length > 0 : checked(from).length > 0;
  const move = (from: TransferSide, which: TransferMove) => {
    const current = targetValues();
    if (which === "all" && from === "target") {
      // Every item that can move goes back; the disabled ones stay.
      commit(
        lists()
          .target.filter((item) => item.disabled)
          .map((item) => item.value),
      );
    } else {
      const picked = checked(from);
      const moving = movable(from)
        .filter((item) => which === "all" || picked.includes(item.value))
        .map((item) => item.value);
      if (moving.length === 0) return;
      commit(
        from === "source"
          ? [...current, ...moving]
          : current.filter((value) => !moving.includes(value)),
      );
    }
    setChecked(from, EMPTY);
  };
  const focusItem = (side: TransferSide, index: number) =>
    store.setState({
      ...store.getState(),
      focused: { ...store.getState().focused, [side]: index },
    });
  const keydown = (side: TransferSide) => (event: WeiUIEvent) => {
    const items = shown(side);
    if (items.length === 0) return;
    const index = store.getState().focused[side];
    const last = items.length - 1;
    if (keyIs(event, "ArrowDown")) focusItem(side, Math.min(last, index + 1));
    else if (keyIs(event, "ArrowUp")) focusItem(side, Math.max(0, index - 1));
    else if (keyIs(event, "Home")) focusItem(side, 0);
    else if (keyIs(event, "End")) focusItem(side, last);
    else if (keyIs(event, " ", "Enter")) {
      const item = items[index];
      if (item !== undefined) toggle(side, item.value);
    } else return;
    prevent(event);
    revealActive(event, () => {
      const item = shown(side)[store.getState().focused[side]];
      return item === undefined ? undefined : itemId(side, item);
    });
  };
  const itemId = (side: TransferSide, item: Item) => ids.part(`${side}-item`, item.value);
  const checkedState = (side: TransferSide): boolean | "mixed" => {
    const enabled = movable(side);
    const picked = checked(side);
    const all = enabled.length > 0 && enabled.every((item) => picked.includes(item.value));
    if (all) return true;
    return enabled.some((item) => picked.includes(item.value)) ? "mixed" : false;
  };

  return {
    ...baseController(store),
    getAll: (side) => lists()[side],
    getItems: shown,
    isChecked: (side, value) => checked(side).includes(value),
    getCheckedState: checkedState,
    getCount: (side) => ({ checked: checked(side).length, shown: shown(side).length }),
    toggle,
    setAllChecked,
    setSearch: (side, search) =>
      store.setState({
        ...store.getState(),
        search: { ...store.getState().search, [side]: search },
      }),
    focusItem,
    canMove,
    move: (from, which) => {
      if (canMove(from, which)) move(from, which);
    },
    getRootProps: () => ({
      attributes: {
        ...semanticPart(component, "root"),
        id: ids.root,
        role: "group",
        "aria-label": text.strings().label,
      },
      defaultName: true,
    }),
    getPanelProps: (side) => ({
      attributes: { ...semanticPart(component, side), id: ids.part(side) },
    }),
    getSelectAllProps: (side) => {
      const state = checkedState(side);
      return {
        attributes: {
          ...semanticPart(component, "selectAll"),
          "data-side": side,
          type: "checkbox",
          "aria-label": text.strings().selectAll(title(side)),
          checked: state === true,
          disabled: movable(side).length === 0,
        },
        // A box that is checked, or mixed, is unchecked by a press; one that is not, is checked.
        listeners: { change: () => setAllChecked(side, state !== true) },
      };
    },
    getSearchProps: (side) => ({
      attributes: {
        ...semanticPart(component, "search"),
        "data-side": side,
        type: "text",
        "aria-label": text.strings().search(title(side)),
        value: store.getState().search[side],
      },
    }),
    getListProps: (side) => {
      const items = shown(side);
      const focused = items[store.getState().focused[side]];
      return {
        attributes: {
          ...semanticPart(component, "list"),
          "data-side": side,
          id: ids.part(`${side}-list`),
          role: "listbox",
          "aria-label": side === "source" ? text.strings().sourceList : text.strings().targetList,
          "aria-multiselectable": "true",
          "aria-activedescendant": focused === undefined ? undefined : itemId(side, focused),
          tabindex: 0,
        },
        listeners: { keydown: keydown(side) },
      };
    },
    getItemProps: (side, index) => {
      const item = shown(side)[index];
      const disabled = item?.disabled ?? false;
      const isChecked = item !== undefined && checked(side).includes(item.value);
      return {
        attributes: {
          ...semanticPart(component, "item", { selected: isChecked, disabled }),
          "data-side": side,
          "data-focused": index === store.getState().focused[side] ? "" : undefined,
          id: item === undefined ? undefined : itemId(side, item),
          role: "option",
          "aria-selected": isChecked,
          "aria-disabled": disabled || undefined,
        },
        listeners: {
          click: (event) => {
            // The item pressed is the list's active one, and the list takes focus, as the arrow
            // keys would leave it.
            focusItem(side, index);
            const at = event.currentTarget as Partial<PartElement> | null | undefined;
            const list = typeof at?.closest === "function" ? at.closest(listSelector) : null;
            (list as Partial<PartElement> | null)?.focus?.();
            // A press on the item's own box: its change has toggled the item already.
            if (isItemCheckbox(event.target)) return;
            if (item !== undefined) toggle(side, item.value);
          },
        },
      };
    },
    getItemCheckboxProps: (side, index) => {
      const item = shown(side)[index];
      return {
        attributes: {
          ...semanticPart(component, "itemCheckbox"),
          type: "checkbox",
          checked: item !== undefined && checked(side).includes(item.value),
          disabled: item?.disabled ?? false,
          // A picture of the item's state, not a control of its own: an option holds nothing that
          // takes focus. A press on it is the item's.
          inert: true,
          "aria-hidden": "true",
        },
        listeners: {
          change: () => {
            focusItem(side, index);
            if (item !== undefined) toggle(side, item.value);
          },
        },
      };
    },
    getControlsProps: () => ({ attributes: semanticPart(component, "controls") }),
    getMoveTriggerProps: (from, which) => {
      const disabled = !canMove(from, which);
      return {
        attributes: {
          ...semanticPart(component, "moveTrigger", { disabled }),
          "data-from": from,
          "data-move": which,
          type: "button",
          disabled,
          "aria-label": moveLabel(from, which),
        },
        listeners: {
          click: () => {
            if (canMove(from, which)) move(from, which);
          },
        },
      };
    },
  };
}

/** Whether a press landed on an item's check box, read structurally off the event's target. */
function isItemCheckbox(target: unknown): boolean {
  return (
    isPartElement(target) && target.closest(partSelector(component, "itemCheckbox")) === target
  );
}
