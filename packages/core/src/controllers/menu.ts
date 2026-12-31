import { type CollectionItem, type CollectionStore, createCollection } from "../collection";
import {
  isExternalHref,
  isPartElement,
  type PartElement,
  partSelector,
  readDirection,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import { type LocalizedOptions, localizedStrings, type MenuStrings, menuStrings } from "../i18n";
import { createIds } from "../ids";
import { anchorAt } from "../layer";
import { easeHeight } from "../panel-height";
import { targetIn, watchLongPress, watchSheetDrag } from "../press";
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
  type Live,
  live,
  ownerPrevented,
  type Point,
  pointOf,
  prevent,
  type Scheduler,
  textOf,
  timeOf,
} from "./shared";

export interface MenuState extends DisclosureState {
  highlightedIndex: number;
  /** The ids of the `actions` gone into, outermost first: none at the menu's own. */
  step: readonly string[];
}

/**
 * One thing a menu given as data offers (`actions`). `Icon` is what the runtime renders before its
 * label: hidden from assistive technology.
 */
// biome-ignore lint/suspicious/noExplicitAny: a runtime renders it as whatever it was given
export interface MenuAction<Icon = any> {
  /** Unique among those beside it. */
  id: string;
  label: string;
  icon?: Icon;
  /** A line of fainter text under its label. */
  description?: string;
  /** Actions of one group stand together: a line parts them from the next group's. */
  group?: string;
  /** `destructive`: it deletes something. */
  color?: "default" | "destructive";
  /** Whether it is the one chosen, of several that stand for each other: it has a mark then. */
  checked?: boolean;
  /** Not possible now. */
  disabled?: boolean;
  /**
   * Why it is not possible, shown under its label in place of its description. It is reached by the
   * keys then, so that it is read out; chosen, it does nothing, and the menu stays.
   */
  disabledReason?: string;
  /** Where it leads: it is a link then. */
  href?: string;
  /**
   * What choosing it goes on to: a next step in the same menu, with a way back. A function is asked
   * only once the step is open, each time the menu is drawn; `undefined` from it says they are still
   * coming.
   */
  actions?: readonly MenuAction<Icon>[] | (() => readonly MenuAction<Icon>[] | undefined);
  /** Whether choosing it closes the menu: off for several in a row. @default true */
  closeOnSelect?: boolean;
  /** What choosing it does: called before the menu's own `onAction`. */
  onSelect?: () => void;
}
/** One row of a menu given as data. */
export interface MenuActionRow<Action extends MenuAction = MenuAction> {
  key: string;
  /** Its place among the rows. */
  index: number;
  /** The way back to the step before, an action, or a line that says actions are coming. */
  kind: "back" | "link" | "action" | "loading";
  /** Whether it leads off the site. */
  external: boolean;
  label: string;
  /** What stands under its label: why it cannot be chosen, else its description. */
  help: string | undefined;
  /** Whether a line parts it from the row before. */
  parted: boolean;
  action: Action | undefined;
}
export interface MenuOptions<Action extends MenuAction = MenuAction>
  extends LocalizedOptions<MenuStrings> {
  id: string;
  /**
   * How many rows a list of `actions` shows at most: of a longer one the last row is a step that
   * holds the rest. Those that delete something stand last then. @default all of them
   */
  moreAfter?: Live<number | undefined>;
  /** What it offers, as data, in place of items written in it. */
  actions?: Live<readonly Action[] | undefined>;
  /** Called with one of `actions` as it is chosen, after its own `onSelect`; not for a next step. */
  onAction?: (action: Action) => void;
  /** The step it is at, for an owner that holds it: the ids gone into, outermost first. */
  step?: Live<readonly string[] | undefined>;
  /** Called with the step a press asks for, further in or back. */
  onStepChange?: (step: readonly string[]) => void;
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
  /** How a long press on the context trigger is waited out. @default the page's timers */
  scheduler?: Scheduler;
}
/** What the runtime says about the content as it renders it. */
export interface MenuContentOptions {
  /** Whether a title is rendered in it: the title then names the menu, and not its trigger. */
  titled?: boolean;
}
/** The kind of choice an item offers. */
export type MenuItemType = "item" | "checkbox" | "radio";
/** What the runtime says about one item as it renders it. */
export interface MenuItemOptions {
  /** @default "item" */
  type?: MenuItemType;
  /** Whether the item is out of reach. Given, it overrides the flag in the collection. */
  disabled?: boolean;
  /** Not possible for now, and said so, yet reached and chosen as ever: choosing it can tell why. */
  dim?: boolean;
  /** Whether a checkbox or radio item is checked. */
  checked?: boolean;
  /** Called when the item is chosen — clicked, or Enter or Space pressed on it — before the menu closes. */
  onSelect?: () => void;
  /** Called with a checkbox item's new state when it is chosen, before the menu closes. */
  onCheckedChange?: (checked: boolean) => void;
  /** Whether choosing it closes the menu. @default true */
  closeOnSelect?: boolean;
}
export interface MenuController<Action extends MenuAction = MenuAction>
  extends Controller<MenuState> {
  readonly collection: CollectionStore;
  /** The rows of the step it is at, of a menu given as data; none for one with items of its own. */
  getActionRows(): readonly MenuActionRow<Action>[];
  /** Which step it is at, as text: another one is another list. */
  getStepKey(): string;
  /** Back to the menu's own actions: for a runtime to call as it opens. */
  startOver(): void;
  /**
   * For a runtime to call with the content once it has rendered another step: the focus, which went
   * with the row pressed, goes to the row highlighted now.
   */
  enterStep(content: unknown): void;
  /** The row of an action, a link's too, or the way back. */
  getActionRowProps(row: MenuActionRow<Action>): WeiDOMProps;
  setItems(items: readonly CollectionItem[]): void;
  open(): void;
  close(): void;
  /** Opens a closed menu, and closes an open one. */
  toggle(): void;
  setOpen(open: boolean): void;
  syncOpen(open: boolean): void;
  isOpen(): boolean;
  /**
   * Whether its context trigger opened it last. It is then placed at the point pressed (Core has
   * told the page's layer where), and focus goes back to what had it.
   */
  openedFromContext(): boolean;
  /** Calls off a long press under way: for a runtime whose menu leaves the page. */
  cancelPending(): void;
  /**
   * A press outside the open content, as the runtime detects it (it alone can tell what is
   * outside). `onInteractOutside` is asked first; unless it prevents `event`, the menu closes.
   */
  interactOutside(event?: WeiUIEvent, onInteractOutside?: (event: WeiUIEvent) => void): void;
  highlight(index: number): void;
  move(direction: 1 | -1): void;
  getRootProps(): WeiDOMProps;
  getTriggerProps(): WeiDOMProps;
  /**
   * What the menu belongs to, a card or a row: a right click on it, a long press, the context menu
   * key and Shift+F10 open the menu there. A text field in it keeps the browser's own.
   */
  getContextTriggerProps(): WeiDOMProps;
  getContentProps(content?: MenuContentOptions): WeiDOMProps;
  /** The panel the open content rests in on a phone, on the bottom edge of the page. */
  getSheetProps(): WeiDOMProps;
  /**
   * Lets a finger pull the rendered sheet down and away, which closes the menu: for a runtime to
   * call once the content shows. Returns what stops it.
   */
  holdSheet(sheet: unknown): () => void;
  /** What the menu is about, over its items. */
  getTitleProps(): WeiDOMProps;
  /** `item`: what the runtime knows of the item it renders; see `MenuItemOptions`. */
  getItemProps(index: number, item?: MenuItemOptions): WeiDOMProps;
  /** The mark that shows a checkbox or radio item checked: decoration, hidden from assistive technology. */
  getItemIndicatorProps(checked?: boolean): WeiDOMProps;
  /** An item's icon: decoration, hidden from assistive technology. */
  getItemIconProps(): WeiDOMProps;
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
const NO_ROWS: readonly never[] = [];
/** The step a long list folds its last rows into. */
const MORE = "wui-more";

const ITEM_ROLES: Readonly<Record<MenuItemType, string>> = {
  item: "menuitem",
  checkbox: "menuitemcheckbox",
  radio: "menuitemradio",
};

/** What the browser's own menu is for: text being typed. */
const TEXT_FIELDS =
  'textarea, select, input:not([type="button"], [type="submit"], [type="reset"], [type="image"], [type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="file"]), [contenteditable]:not([contenteditable="false"])';

/** The kind of pointer an event came from: a runtime's wrapped event may hold it alone. */
function pointerTypeOf(event: WeiUIEvent): string | undefined {
  type Pointer = { pointerType?: string; nativeEvent?: { pointerType?: string } | null };
  const { pointerType, nativeEvent } = event as WeiUIEvent & Pointer;
  return (pointerType ?? nativeEvent?.pointerType) || undefined;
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
 * item and an item's icon are not part of what a user types. `undefined` for a key that does not
 * come from a page.
 */
function shownLabels(event: WeiUIEvent): (string | undefined)[] | undefined {
  const content = event.currentTarget;
  if (!isPartElement(content)) return undefined;
  const items = contentItems(content);
  if (items.length === 0) return undefined;
  const marks = `${partSelector("menu", "itemIndicator")}, ${partSelector("menu", "itemIcon")}`;
  return items.map((item) => {
    let text = textOf(item);
    for (const mark of Array.from(item.querySelectorAll(marks))) {
      const shown = textOf(mark);
      if (text !== undefined && shown) text = text.replace(shown, "");
    }
    return text;
  });
}

export function createMenuController<Action extends MenuAction = MenuAction>(
  options: MenuOptions<Action>,
): MenuController<Action> {
  const ids = createIds("menu", options.id);
  const collection = createCollection();
  const store = createStore<MenuState>({
    open: options.defaultOpen ?? false,
    highlightedIndex: -1,
    step: [],
  });

  const text = localizedStrings(menuStrings, options);
  /** A long list, with what is over `most` rows behind one more step. */
  const folded = (actions: readonly Action[], most: number | undefined): readonly Action[] => {
    if (most === undefined || !(most >= 2) || actions.length <= most) return actions;
    const last = actions.filter((action) => action.color === "destructive");
    const all = [...actions.filter((action) => action.color !== "destructive"), ...last];
    const kept = all.slice(0, Math.floor(most) - 1);
    return [
      ...kept,
      {
        id: MORE,
        label: text.strings().more,
        group: MORE,
        actions: all.slice(kept.length),
      } as unknown as Action,
    ];
  };

  /** The step a press asks for, while what follows from it is worked out before its owner has it. */
  let ahead: readonly string[] | undefined;
  const getStep = () => ahead ?? live(options.step) ?? store.getState().step;
  /* A menu given as data: the rows of the step it is at. */
  let made:
    | {
        from: readonly Action[];
        step: readonly string[];
        most: number | undefined;
        rows: readonly MenuActionRow<Action>[];
      }
    | undefined;
  const getActionRows = (): readonly MenuActionRow<Action>[] => {
    const from = live(options.actions);
    if (from === undefined) return NO_ROWS;
    const step = getStep();
    const most = live(options.moreAfter);
    if (made?.from === from && made.step === step && made.most === most) return made.rows;
    let actions = folded(from, most);
    let into: Action | undefined;
    /** What is asked for as it is drawn is asked anew each time. */
    let asked = false;
    let coming = false;
    for (const id of step) {
      const next = actions.find((action) => action.id === id);
      // Its owner has taken it away meanwhile: as far as there still is something.
      if (!next?.actions) break;
      into = next;
      asked ||= typeof next.actions === "function";
      const given = typeof next.actions === "function" ? next.actions() : next.actions;
      coming = given === undefined;
      actions = (given ?? []) as readonly Action[];
      // What was over is not folded once more: it all shows, and scrolls.
      if (id !== MORE) actions = folded(actions, most);
    }
    const rows: MenuActionRow<Action>[] = into
      ? [
          {
            key: "back",
            index: 0,
            kind: "back",
            label: into.label,
            help: undefined,
            parted: false,
            external: false,
            action: undefined,
          },
        ]
      : [];
    if (coming)
      rows.push({
        key: "loading",
        index: rows.length,
        kind: "loading",
        label: text.strings().loading,
        help: undefined,
        parted: true,
        external: false,
        action: undefined,
      });
    for (const [at, action] of actions.entries())
      rows.push({
        key: `action:${action.id}`,
        index: rows.length,
        kind: action.href !== undefined && !action.disabled ? "link" : "action",
        label: action.label,
        help: (action.disabled && action.disabledReason) || action.description,
        parted: at === 0 ? into !== undefined : action.group !== actions[at - 1]?.group,
        external: action.href !== undefined && isExternalHref(action.href),
        action,
      });
    made = asked ? undefined : { from, step, most, rows };
    return rows;
  };
  const isData = () => live(options.actions) !== undefined;
  /** What the keys go through: the rows of its data, or the items written in it. */
  const items = (): readonly CollectionItem[] =>
    isData()
      ? getActionRows().map(({ key, kind, label, action }) => ({
          value: key,
          label,
          disabled: kind === "loading" || (action?.disabled === true && !action.disabledReason),
        }))
      : collection.items;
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
  const edge = (which: "first" | "last") => {
    if (!isData()) return collection.nextEnabled(-1, which === "first" ? 1 : -1);
    const rows = items();
    return which === "first"
      ? rows.findIndex((row) => !row.disabled)
      : rows.map((row) => !row.disabled).lastIndexOf(true);
  };
  /** To the step `step`, with the row that `to` is the place of highlighted, or the next after it. */
  const goTo = (step: readonly string[], to: number) => {
    if (live(options.step) === undefined) store.setState({ ...store.getState(), step });
    options.onStepChange?.(step);
    ahead = step;
    const rows = items();
    ahead = undefined;
    const found = rows.findIndex((row, index) => index >= to && !row.disabled);
    highlight(found < 0 ? 0 : found);
  };
  const goInto = (action: Action) => goTo([...getStep(), action.id], 1);
  const goBack = () => {
    const step = getStep();
    const left = step[step.length - 1];
    const before = step.slice(0, -1);
    goTo(before, 0);
    ahead = before;
    const row = getActionRows().find(({ action }) => action?.id === left);
    ahead = undefined;
    if (row) highlight(row.index);
  };
  const syncOpen = (open: boolean) =>
    store.setState({
      ...store.getState(),
      open,
      highlightedIndex: open ? store.getState().highlightedIndex : -1,
    });
  let fromContext = false;
  let contextTriggerId: string | undefined;
  /**
   * `from`: the item an opening highlights, when the way it was opened says. `context`: whether the
   * context trigger opens it; closed again, how it was opened still says where focus goes back.
   */
  const setOpen = (open: boolean, from?: "first" | "last", context = false) => {
    if (open === isOpen()) return;
    if (open) fromContext = context;
    highlightOnItems = false;
    const onOpen = from ?? (options.highlightOnOpen === "first" ? "first" : undefined);
    if (open && getStep().length > 0) goTo([], 0);
    store.setState({
      ...store.getState(),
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
        items(),
        store.getState().highlightedIndex,
        direction,
        options.loop ?? true,
      ),
    );
  };

  let cancelPress = () => {};
  /** Whether the last press on the context trigger was a finger's. */
  let touched = false;
  const openAt = (trigger: unknown, at: Point | Element) => {
    cancelPress();
    // A shared trigger (a tab, for example) may own its ID. Remember only the ID, not the node.
    const id = (trigger as { id?: unknown } | null)?.id;
    contextTriggerId = typeof id === "string" && id ? id : ids.part("contextTrigger");
    anchorAt(trigger, at);
    setOpen(true, undefined, true);
  };

  let search = "";
  let searchedAt = Number.NEGATIVE_INFINITY;
  const typingAhead = (event: WeiUIEvent) =>
    search !== "" && timeOf(event) - searchedAt <= TYPEAHEAD_PAUSE;
  /** A letter typed in the menu highlights the next item whose label starts with what was typed. */
  const typeahead = (event: WeiUIEvent) => {
    const key = event.key;
    if (key === undefined || key.length !== 1 || isShortcut(event)) return;
    const known = items();
    const labels = (shownLabels(event) ?? known.map((item) => item.label)).map((label, index) =>
      known[index]?.disabled ? undefined : label?.trim().toLocaleLowerCase(),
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
  /** Along the line: into the next step of the row highlighted, and back out of this one. */
  const stepKey = (event: WeiUIEvent): boolean => {
    if (!isData()) return false;
    const { highlightedIndex } = store.getState();
    const step = getStep();
    const rtl = readDirection(event.currentTarget) === "rtl";
    const action = getActionRows()[highlightedIndex]?.action;
    if (keyIs(event, rtl ? "ArrowLeft" : "ArrowRight") && action?.actions && !action.disabled)
      goInto(action);
    else if (step.length > 0 && keyIs(event, rtl ? "ArrowRight" : "ArrowLeft", "Escape")) goBack();
    else return false;
    prevent(event);
    return true;
  };
  const keydown = (event: WeiUIEvent) => {
    if (stepKey(event)) return;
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

  const getItemProps = (index: number, item: MenuItemOptions = {}): WeiDOMProps => {
    const disabled = item.disabled ?? items()[index]?.disabled ?? false;
    const highlighted = store.getState().highlightedIndex === index;
    const type = item.type ?? "item";
    const checkable = type !== "item";
    const checked = item.checked ?? false;
    const choose = () => {
      if (disabled) return;
      item.onSelect?.();
      if (type === "checkbox") item.onCheckedChange?.(!checked);
      if (item.closeOnSelect !== false) setOpen(false);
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
        "aria-disabled": disabled || item.dim || undefined,
        ...(item.dim ? { "data-dim": "" } : {}),
        ...(checkable ? { "aria-checked": checked, "data-checked": checked ? "" : undefined } : {}),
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
  };
  /** The step `enterStep` last saw. */
  let entered: string | undefined;
  const getStepKey = () => JSON.stringify(getStep());

  return {
    ...baseController(store),
    collection,
    getActionRows,
    getStepKey,
    startOver: () => {
      if (getStep().length > 0) goTo([], 0);
    },
    enterStep: (content) => {
      const step = getStepKey();
      const another = entered !== undefined && entered !== step;
      entered = step;
      if (!another || !isOpen() || !isPartElement(content)) return;
      const [row] = contentItems(content).filter((item) =>
        (item as unknown as Element).matches("[data-highlighted]"),
      );
      (row ?? content).focus({ preventScroll: true });
    },
    getActionRowProps: ({ index, kind, action }) => {
      if (action === undefined)
        return getItemProps(index, { disabled: false, closeOnSelect: false, onSelect: goBack });
      const { checked, disabled = false, disabledReason, actions } = action;
      const told = disabled && !!disabledReason;
      const props = getItemProps(index, {
        type: checked === undefined ? "item" : "radio",
        checked,
        disabled: disabled && !told,
        dim: told,
        closeOnSelect: !told && !actions && action.closeOnSelect !== false,
        onSelect: () => {
          if (told) return;
          if (actions) return goInto(action);
          action.onSelect?.();
          options.onAction?.(action);
        },
      });
      return {
        ...props,
        attributes: {
          ...props.attributes,
          "aria-haspopup": actions && !disabled ? "menu" : undefined,
          ...(kind === "link"
            ? {
                href: action.href,
                ...(isExternalHref(action.href)
                  ? { target: "_blank", rel: "noopener noreferrer" }
                  : {}),
              }
            : {}),
        },
      };
    },
    setItems: (items) => {
      // The rows of its data are its items.
      if (isData()) return;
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
    openedFromContext: () => fromContext,
    cancelPending: () => cancelPress(),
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
    getContextTriggerProps: () => ({
      attributes: {
        ...semanticPart("menu", "contextTrigger", {
          state: fromContext && isOpen() ? "open" : "closed",
        }),
        id: ids.part("contextTrigger"),
      },
      listeners: {
        pointerdown: (event) => {
          cancelPress();
          const kind = pointerTypeOf(event);
          touched = kind === "touch";
          const finger = touched || (kind === "pen" && (event as { button?: number }).button === 0);
          if (!finger || isOpen() || targetIn(event, TEXT_FIELDS) === undefined) return;
          const trigger = event.currentTarget;
          cancelPress = watchLongPress(event, (point) => openAt(trigger, point), options.scheduler);
        },
        contextmenu: (event) => {
          const target = targetIn(event, TEXT_FIELDS);
          if (target === undefined) return;
          prevent(event);
          // A finger's comes of the long press that is opening it. The context menu key sends one
          // too, after its keydown.
          if (isOpen() || (pointerTypeOf(event) ?? (touched && "touch")) === "touch") return;
          const point = pointOf(event);
          openAt(event.currentTarget, point && (point.x || point.y) ? point : target);
        },
        keydown: (event) => {
          touched = false;
          const { shiftKey } = event as { shiftKey?: boolean };
          if (!keyIs(event, "ContextMenu") && !(shiftKey && keyIs(event, "F10"))) return;
          const target = targetIn(event, TEXT_FIELDS);
          if (target === undefined) return;
          prevent(event);
          openAt(event.currentTarget, target);
        },
        // Held by a finger, a link or a picture in it would be picked up instead.
        dragstart: (event) => {
          if (touched) prevent(event);
        },
      },
    }),
    getContentProps: ({ titled = false } = {}) => ({
      attributes: {
        ...semanticPart("menu", "content", { state: state() }),
        id: ids.part("content"),
        role: "menu",
        "aria-labelledby": titled
          ? ids.part("title")
          : fromContext
            ? contextTriggerId
            : ids.part("trigger"),
        ...(closedContent === "unmounted"
          ? {}
          : closedContent === "inert"
            ? { inert: !isOpen() }
            : { hidden: !isOpen() }),
        tabindex: -1,
      },
      listeners: {
        keydown,
        // The key or the finger that opened it here may still ask for the browser's own menu.
        contextmenu: (event) => {
          if (fromContext) prevent(event);
        },
      },
    }),
    getSheetProps: () => ({ attributes: semanticPart("menu", "sheet") }),
    holdSheet: (sheet) => {
      const letGo = watchSheetDrag(sheet, () => setOpen(false));
      const element = sheet as HTMLElement | null | undefined;
      // Another step is another height. Beside its trigger there is no box to give one.
      const still = element?.ownerDocument ? easeHeight(element, () => true) : () => {};
      return () => {
        letGo();
        still();
      };
    },
    getTitleProps: () => ({
      attributes: { ...semanticPart("menu", "title"), id: ids.part("title") },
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
        if (item.closeOnSelect !== false) setOpen(false);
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
          "aria-disabled": disabled || item.dim || undefined,
          ...(item.dim ? { "data-dim": "" } : {}),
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
    getItemIconProps: () => ({
      attributes: { ...semanticPart("menu", "itemIcon"), "aria-hidden": true },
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
