import {
  isExternalHref,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../dom";
import { swallowClick, targetIn } from "../press";
import { createStore } from "../store";
import {
  asksForNewTab,
  baseController,
  type Controller,
  capturePointer,
  clamp,
  fieldValue,
  keyIs,
  type Live,
  live,
  lostPointer,
  pointerTaken,
  pointOf,
  prevent,
  releasePointer,
  updateStore,
} from "./shared";

/** What swiping an item one way does. */
export interface ListItemAction<Icon = unknown> {
  /** What it does, in a word or two: shown beside the item as it moves aside. */
  label: string;
  /** Drawn before the label. */
  icon?: Icon;
  /** Whether it is in force already, and doing it again takes it back. @default false */
  on?: boolean;
  /** Called when the item is let go past three tenths of its width. */
  onSelect?: () => void;
}
/** The edge of an item a swipe uncovers: `start` as it moves towards the end of the line. */
export type ListItemSide = "start" | "end";
/** What an item's title is: a link, a button, or plain text where choosing it does nothing. */
export type ListItemElement = "a" | "button" | "div";

export interface ListItemState {
  /** The edge a finger uncovers now, while one holds the item aside. */
  swiping: ListItemSide | undefined;
  /** How far aside it is held, in pixels. */
  offset: number;
  /** Whether letting it go here does what is swiped to. */
  ready: boolean;
}
/** One of the values a setting may have (`options`). */
export interface ListItemChoice {
  value: string;
  label: string;
  /** A line of fainter text under its label, where they stand in a menu. */
  description?: string;
  disabled?: boolean;
}
export interface ListItemOptions<Action extends ListItemAction = ListItemAction> {
  /**
   * The values the setting it stands for may have, one of which is its `choice`: side by side at its
   * end where they are few and short and there is room, else in a menu the whole item opens.
   */
  options?: Live<readonly ListItemChoice[] | undefined>;
  /** Which of `options` it has now. */
  choice?: Live<string | undefined>;
  /** Called with the one of `options` a press asks for. */
  onChoiceChange?: (value: string) => void;
  /** Where it leads: its title is a link, and a press anywhere on the item follows it. */
  href?: Live<string | undefined>;
  /**
   * Whether that leads off the site: it opens in a new tab.
   * @default told from `href`
   */
  external?: Live<boolean | undefined>;
  /**
   * Called when the item is chosen. With `href`, in place of following the link here; a press that
   * asks for a new tab is still the browser's.
   */
  onSelect?: () => void;
  /**
   * Whether the setting it stands for is on: the item is a switch then, and a press anywhere on it
   * asks for the other state. Not with `href`.
   */
  checked?: Live<boolean | undefined>;
  /** Called with the state a press asks for, of an item with `checked`. */
  onCheckedChange?: (checked: boolean) => void;
  /** Out of reach: it cannot be chosen, nor swiped. */
  disabled?: Live<boolean>;
  /** Whether it is the one open beside the list: tinted, and said so to a screen reader. */
  selected?: Live<boolean>;
  /** Whether it is the current one, what plays or runs now: its title takes the accent colour. */
  current?: Live<boolean>;
  /**
   * Whether what a press on it opens below it is open now: said to a screen reader on its title.
   * Left out, it opens nothing there.
   */
  expanded?: Live<boolean | undefined>;
  /** What swiping it towards the end of the line does, by finger or pen. */
  swipeStart?: Live<Action | undefined>;
  /** What swiping it towards the start of the line does, by finger or pen. */
  swipeEnd?: Live<Action | undefined>;
  /**
   * Reads the writing direction an element is laid out in, which the swipes follow.
   * @default left to right
   */
  direction?: (element: unknown) => "ltr" | "rtl";
}
export interface ListItemController<Action extends ListItemAction = ListItemAction>
  extends Controller<ListItemState> {
  /** What its title is, by what it was given: `href`, `onSelect`, or neither. */
  getElement(): ListItemElement;
  /** Whether its `options` may stand side by side: few, and short. */
  isChoiceShort(): boolean;
  /** Whether they are so short that they do on a phone as well. */
  isChoiceTiny(): boolean;
  /** The label of its `choice`; `""` for none. */
  getChoiceLabel(): string;
  /** The browser's own list of its `options`, over the whole item. */
  getSelectProps(): WeiDOMProps;
  /** Its `options` side by side. */
  getChoicesProps(): WeiDOMProps;
  getChoiceProps(choice: ListItemChoice): WeiDOMProps;
  /** Whether a swipe does anything on it. */
  isSwipeable(): boolean;
  /** What the swipe that uncovers `side` does. */
  getAction(side: ListItemSide): Action | undefined;
  /**
   * For a runtime to call with the item while it is selected: what it stands in, in its list (the
   * trigger of its menu, a virtual list's place), says so as well. Returns what takes that back.
   */
  markSelected(item: unknown): () => void;
  getRootProps(): WeiDOMProps;
  /** Its title where that is a link or a button, whose press is the whole item's. */
  getLinkProps(): WeiDOMProps;
  /**
   * What shows at `side` as the item moves aside. Hidden from assistive technology: the menu that
   * goes with the item offers the same action to everyone.
   */
  getActionProps(side: ListItemSide): WeiDOMProps;
  /** The handle a reader moves it by, in a List with `onReorder`. */
  getHandleProps(): WeiDOMProps;
  /** What lies below the rest of it. */
  getContentProps(): WeiDOMProps;
}

/** How far a finger goes, in pixels, before its way says whether it swipes or scrolls. */
const SWIPE_START = 8;
/** The share of its width an item is moved aside before letting go does something. */
const SWIPE_SHARE = 0.3;
/** The strips along the sides of the page, in pixels, that belong to the system's back gesture. */
const PAGE_EDGE = 32;
/** What stands between an item and its list, one in another. */
const AROUND = `${partSelector("menu", "contextTrigger")}, wui-menu`;
const PLACE = partSelector("virtual-list", "item");
/** A press in one of these moves a caret, or drags a thumb. */
const FIELDS = 'input, textarea, select, [contenteditable]:not([contenteditable="false"])';

/** What Core reads off a pointer event here, structurally. */
interface PressFields {
  pointerId?: number;
  pointerType?: string;
  isPrimary?: boolean;
  button?: number;
}
type PressEvent = WeiUIEvent & PressFields;

const RESTING: ListItemState = { swiping: undefined, offset: 0, ready: false };

/**
 * An item of a list: its title is a link or a button whose press the whole item takes, so that the
 * controls inside it stay beside it and never inside one; a finger moves it aside to do one of two
 * things. A swipe is the finger's only once it sets out along the line: down the page it scrolls,
 * held still it is a long press.
 */
export function createListItemController<Action extends ListItemAction = ListItemAction>(
  options: ListItemOptions<Action> = {},
): ListItemController<Action> {
  const store = createStore<ListItemState>(RESTING);
  const isDisabled = () => live(options.disabled ?? false);
  const getElement = (): ListItemElement =>
    live(options.href) !== undefined
      ? "a"
      : options.onSelect || live(options.checked) !== undefined
        ? "button"
        : "div";
  const getAction = (side: ListItemSide) =>
    live(side === "start" ? options.swipeStart : options.swipeEnd);
  const isSwipeable = () =>
    !isDisabled() && (getAction("start") !== undefined || getAction("end") !== undefined);

  let press:
    | {
        id: number | undefined;
        element: Partial<Element> | null | undefined;
        x: number;
        y: number;
        /** The edge it uncovers, once it has set out, for as long as the finger stays down. */
        side?: ListItemSide;
        /** Which way that moves the item on the page. */
        sign: 1 | -1;
        width: number;
      }
    | undefined;
  const letGo = () => {
    const held = press;
    press = undefined;
    if (held?.side === undefined) return;
    store.setState(RESTING);
    releasePointer(held.element, held.id);
  };
  const ours = (event: PressEvent) => press !== undefined && press.id === event.pointerId;

  const swipe = {
    pointerdown: (event: PressEvent) => {
      // A second finger ends it; so does a new press after one that ended off the page, unheard.
      letGo();
      const finger =
        event.pointerType === "touch" || (event.pointerType === "pen" && event.button === 0);
      const at = pointOf(event);
      if (!finger || event.isPrimary === false || at === undefined || !isSwipeable()) return;
      if (pointerTaken(event) || targetIn(event, FIELDS) === undefined) return;
      const element = event.currentTarget as Partial<Element> | null | undefined;
      const page = element?.ownerDocument?.documentElement?.clientWidth || Number.POSITIVE_INFINITY;
      if (at.x < PAGE_EDGE || at.x > page - PAGE_EDGE) return;
      press = { id: event.pointerId, element, ...at, sign: 1, width: 0 };
    },
    pointermove: (event: PressEvent) => {
      const at = pointOf(event);
      if (press === undefined || !ours(event) || at === undefined) return;
      if (press.side === undefined) {
        const across = at.x - press.x;
        const down = at.y - press.y;
        const taken = pointerTaken(event);
        if (!taken && Math.hypot(across, down) < SWIPE_START) return;
        const onwards = options.direction?.(press.element) === "rtl" ? -1 : 1;
        const side = across * onwards > 0 ? "start" : "end";
        // The way it sets out says what it is: a scroll, or a drag of something inside, stays that.
        if (taken || Math.abs(down) >= Math.abs(across) || getAction(side) === undefined) {
          press = undefined;
          return;
        }
        press.side = side;
        press.sign = across > 0 ? 1 : -1;
        press.width = press.element?.getBoundingClientRect?.().width ?? 0;
        press.x = at.x;
        capturePointer(event);
      }
      const offset = clamp((at.x - press.x) * press.sign, 0, press.width);
      updateStore(store, {
        swiping: press.side,
        offset,
        ready: offset > 0 && offset >= press.width * SWIPE_SHARE,
      });
    },
    pointerup: (event: PressEvent) => {
      if (!ours(event)) return;
      const side = press?.side;
      const { ready } = store.getState();
      const document = press?.element?.ownerDocument;
      letGo();
      if (side === undefined) return;
      // A pen's release still clicks where it is let go: that is no choice of the item.
      if (document) swallowClick(document);
      if (ready) getAction(side)?.onSelect?.();
    },
    pointercancel: (event: PressEvent) => {
      if (ours(event)) letGo();
    },
    lostpointercapture: (event: PressEvent) => {
      if (ours(event) && lostPointer(event)) letGo();
    },
  };

  const choices = () => live(options.options) ?? [];
  /** How wide their labels are together, in letters: a sign of Chinese or Japanese is two. */
  const choiceWidth = () =>
    choices().reduce(
      (sum, { label }) =>
        Array.from(label).reduce((all, sign) => all + (sign > "\u2e80" ? 2 : 1), sum),
      0,
    );
  const chooseValue = (value: string) => {
    if (!isDisabled() && value !== live(options.choice)) options.onChoiceChange?.(value);
  };

  return {
    ...baseController(store),
    isChoiceShort: () => choices().length <= 4 && choiceWidth() <= 28,
    isChoiceTiny: () => choices().length <= 4 && choiceWidth() + 3 * choices().length <= 22,
    getChoiceLabel: () =>
      choices().find(({ value }) => value === live(options.choice))?.label ?? "",
    getSelectProps: () => ({
      attributes: {
        ...semanticPart("list-item", "select"),
        value: live(options.choice) ?? "",
        disabled: isDisabled() || undefined,
      },
      listeners: {
        change: (event) => {
          const value = fieldValue(event.currentTarget);
          if (value !== undefined) chooseValue(value);
        },
      },
    }),
    getChoicesProps: () => ({
      attributes: {
        ...semanticPart("list-item", "choices"),
        role: "radiogroup",
      },
    }),
    getChoiceProps: ({ value, disabled }) => {
      const choice = live(options.choice);
      const all = choices().filter((each) => !each.disabled);
      const off = disabled === true || isDisabled();
      const stop = all.some((each) => each.value === choice) ? choice : all[0]?.value;
      return {
        attributes: {
          ...semanticPart("list-item", "choice", { disabled: off }),
          type: "button",
          role: "radio",
          "aria-checked": value === choice,
          disabled: off,
          tabindex: value === stop ? 0 : -1,
        },
        listeners: {
          click: () => chooseValue(value),
          keydown: (event) => {
            const button = event.currentTarget as HTMLElement;
            const rtl = options.direction?.(button) === "rtl";
            const on = keyIs(event, "ArrowDown", rtl ? "ArrowLeft" : "ArrowRight");
            if (!on && !keyIs(event, "ArrowUp", rtl ? "ArrowRight" : "ArrowLeft")) return;
            prevent(event);
            const at = all.findIndex((each) => each.value === value);
            const next = all[(at + (on ? 1 : -1) + all.length) % all.length];
            if (!next) return;
            const buttons = button.parentElement?.querySelectorAll("button") ?? [];
            const place = choices().indexOf(next);
            buttons[place]?.focus();
            chooseValue(next.value);
          },
        },
      };
    },
    getElement,
    isSwipeable,
    getAction,
    markSelected: (item) => {
      const element = item as Partial<Element> | null | undefined;
      const around: Element[] = [];
      let at = element?.parentElement;
      for (; at?.matches(AROUND); at = at.parentElement) around.push(at);
      // The rows of a virtual list are its consumer's, who may wrap them.
      const place = element?.closest?.(`${PLACE}, [role="list"]`);
      if (place?.matches(PLACE)) around.push(place);
      for (const each of around) each.setAttribute("data-selected", "");
      return () => {
        for (const each of around) each.removeAttribute("data-selected");
      };
    },
    getRootProps: () => {
      const { swiping, offset, ready } = store.getState();
      return {
        attributes: {
          ...semanticPart("list-item", "root", {
            disabled: isDisabled(),
            selected: live(options.selected ?? false),
          }),
          "data-swiping": swiping,
          "data-ready": ready ? "" : undefined,
        },
        listeners: isSwipeable() ? swipe : undefined,
        style:
          swiping === undefined
            ? undefined
            : {
                "--wui-list-item-shift": `${offset * (press?.sign ?? 1)}px`,
                "--wui-list-item-reveal": `${offset}px`,
              },
      };
    },
    getLinkProps: () => {
      const link = getElement() === "a";
      const disabled = isDisabled();
      const checked = link ? undefined : live(options.checked);
      return {
        attributes: {
          ...semanticPart("list-item", "link", { disabled }),
          ...(checked === undefined ? {} : { role: "switch", "aria-checked": checked }),
          ...(!link
            ? { type: "button", disabled }
            : disabled
              ? { role: "link", "aria-disabled": true }
              : {
                  href: live(options.href),
                  ...((live(options.external) ?? isExternalHref(live(options.href))) && {
                    target: "_blank",
                    rel: "noopener noreferrer",
                  }),
                }),
          "aria-current": live(options.current ?? false) ? "true" : undefined,
          "aria-expanded": live(options.expanded),
        },
        listeners: {
          click: (event: PressEvent) => {
            if (isDisabled()) {
              prevent(event);
              return;
            }
            if (checked !== undefined) {
              options.onCheckedChange?.(!checked);
              return;
            }
            const choose = options.onSelect;
            if (choose === undefined || (link && asksForNewTab(event))) return;
            prevent(event);
            choose();
          },
        },
      };
    },
    getActionProps: (side) => ({
      attributes: {
        ...semanticPart("list-item", "action"),
        "data-side": side,
        "data-on": getAction(side)?.on ? "" : undefined,
        "aria-hidden": true,
      },
    }),
    getHandleProps: () => ({
      attributes: {
        ...semanticPart("list-item", "handle"),
        type: "button",
        disabled: isDisabled() || undefined,
      },
    }),
    getContentProps: () => ({ attributes: semanticPart("list-item", "content") }),
  };
}
