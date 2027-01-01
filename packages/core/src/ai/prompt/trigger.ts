/*
 * PromptTrigger (docs/design/ai-components.md §7.3): one mechanism for slash commands and
 * @-mentions. A trigger character at a word start opens a listbox at the caret, filtered by what
 * is typed after it. The textarea stays a `textbox` (D10: HTML-ARIA allows no `combobox` role on a
 * `textarea`); it points at the listbox with `aria-controls` and at the highlighted option with
 * `aria-activedescendant`, and keeps focus throughout.
 *
 * Not Core's combobox: there, the input's whole value is the query. Here the query is a token
 * inside a multi-line text, so this controller finds the token itself and composes the listbox
 * pieces (`stepListboxHighlight`, `createItemMatcher`, `labelContains`, `computeFloatingPosition`).
 */

import type { CollectionItem } from "../../collection";
import { createItemMatcher, type ListboxFilter, labelContains } from "../../controllers/combobox";
import { stepListboxHighlight } from "../../controllers/select";
import {
  baseController,
  type Controller,
  fieldValue,
  isComposingKey,
  type Live,
  live,
  pageTimers,
  prevent,
  type Rect,
  revealActive,
  updateStore,
} from "../../controllers/shared";
import { describeDiagnostic, warnOnce } from "../../diagnostics";
import { semanticPart, type WeiDOMProps, type WeiUIEvent } from "../../dom";
import { createIds } from "../../ids";
import { computeFloatingPosition, type FloatingPosition, type SizeLike } from "../../positioning";
import { createStore } from "../../store";
import { announceThrough } from "../announcer";
import { type AiControllerOptions, aiTextFor } from "../options";
import { type CaretMeasure, caretRect } from "./caret";
import { editText, type PromptEdit, writeEdit } from "./prompt-input";

export interface PromptTriggerItem extends CollectionItem {
  description?: string;
  /** What is written in place of the typed token. @default `${char}${label} ` */
  insert?: string;
}

export interface PromptTriggerDefinition {
  /** Exactly one character (WUI210). */
  char: string;
  /** `"command"`, `"mention"`, or the owner's own. */
  kind: string;
  /** The listbox's accessible name: "Commands". */
  label: string;
  /** Opens only at the very start of the text. @default true for "/", false otherwise */
  startOfInput?: boolean;
  /** The query may hold spaces. @default false */
  allowSpaces?: boolean;
  items: Live<readonly PromptTriggerItem[]>;
  /** @default labelContains */
  filter?: ListboxFilter<PromptTriggerItem>;
  loading?: Live<boolean>;
}

export interface PromptTriggerState {
  open: boolean;
  /** The kind of the open trigger. */
  kind: string | undefined;
  /** What follows the trigger character. */
  query: string;
  /** Where the trigger character is in the text; -1 while closed. */
  start: number;
  highlightedIndex: number;
  /** Where the popup is, once `place` has measured it; until then the stylesheet places it. */
  position: FloatingPosition | undefined;
}

export interface PromptTriggerOptions extends AiControllerOptions {
  id: string;
  /** @remarks Trigger definitions that detect text in the prompt and open their associated choices. */
  triggers: Live<readonly PromptTriggerDefinition[]>;
  /** The query of the open trigger changed (or it opened): fetch items for it here. */
  onQueryChange?: (kind: string, query: string) => void;
  /** An item was chosen. `false` skips the insertion: a command that runs at once. */
  onSelect?: (kind: string, item: PromptTriggerItem) => unknown;
  /** The arrow keys wrap around the list. @default true */
  loop?: Live<boolean>;
  /** `"unmounted"`: a closed popup is not rendered; `"hidden"`: rendered `hidden`. @default "unmounted" */
  closedContent?: "unmounted" | "hidden";
  /**
   * How an item chosen by key or by pointer is written into the textarea (`PromptEdit`).
   * @default into the textarea the trigger last heard from, as the user's own edit (`writeEdit`)
   */
  write?: (edit: PromptEdit) => void;
  /** Where the caret is drawn, for `placeAt`. @default caretRect */
  measureCaret?: CaretMeasure;
}

export interface PromptTriggerController extends Controller<PromptTriggerState> {
  /** Looks at the text around the caret: opens, filters or closes. */
  detect(value: string, caret: number): void;
  close(): void;
  highlight(index: number): void;
  /**
   * Chooses the item at `index` of the shown items: the edit that writes it, or `undefined` when
   * nothing is to be written (no such item, or `onSelect` said `false`). The list closes either way.
   */
  choose(index: number): PromptEdit | undefined;
  /** Places the popup from the caret's box, the popup's size and the viewport's. */
  place(caret: Rect, popup: SizeLike, viewport: SizeLike): void;
  /**
   * Places `popup` (its element) at the caret of the textarea the trigger last heard from,
   * measured with `measureCaret`, in the viewport of its page. Nothing while closed or unmeasured.
   */
  placeAt(popup: unknown): void;
  /** The item at `index` of the shown items. */
  getItem(index: number): PromptTriggerItem | undefined;
  /**
   * Tells the controller the items may have changed (an owner's list that arrives later): the
   * result count is said again when it changed.
   */
  syncResults(): void;
  /** The definition of the open trigger. */
  getDefinition(): PromptTriggerDefinition | undefined;
  /** The items the open trigger shows now, filtered. */
  getItems(): readonly PromptTriggerItem[];
  /** "No matches", "Loading", or nothing while there are items. */
  getStatusText(): string;
  getTextareaProps(): WeiDOMProps;
  getPopupProps(): WeiDOMProps;
  getListboxProps(): WeiDOMProps;
  getItemProps(index: number): WeiDOMProps;
  /** The item's label: its accessible name, apart from its description. */
  getItemLabelProps(index: number): WeiDOMProps;
  getItemDescriptionProps(index: number): WeiDOMProps;
  getStatusProps(): WeiDOMProps;
}

/** How long the result count waits for typing to settle before it is said. */
export const TRIGGER_ANNOUNCE_DELAY = 500;

/** How far back from the caret a trigger character is looked for. */
const LOOK_BACK = 100;

const isSpace = (character: string | undefined) => character !== undefined && /\s/.test(character);

/** The definitions that can work: one character each, no character twice (WUI210 for the rest). */
function usable(definitions: readonly PromptTriggerDefinition[]): PromptTriggerDefinition[] {
  const seen = new Set<string>();
  const kept: PromptTriggerDefinition[] = [];
  for (const definition of definitions) {
    if (definition.char.length !== 1 || seen.has(definition.char)) {
      warnOnce(
        "WUI210",
        describeDiagnostic(
          `the prompt trigger "${definition.kind}" has the character "${definition.char}", which ${
            seen.has(definition.char) ? "another trigger already has" : "is not one character"
          }, so it never opens`,
          "give each trigger one character of its own",
        ),
      );
      continue;
    }
    seen.add(definition.char);
    kept.push(definition);
  }
  return kept;
}

/** The trigger token the caret is in, if any. */
export function findTriggerToken(
  definitions: readonly PromptTriggerDefinition[],
  value: string,
  caret: number,
): { definition: PromptTriggerDefinition; start: number; query: string } | undefined {
  if (definitions.length === 0) return undefined;
  const spacesAllowed = definitions.some((definition) => definition.allowSpaces);
  let sawSpace = false;
  for (
    let index = Math.min(caret, value.length) - 1;
    index >= 0 && caret - index <= LOOK_BACK;
    index -= 1
  ) {
    const character = value[index];
    if (character === "\n" || character === "\r") return undefined;
    const definition = definitions.find((each) => each.char === character);
    if (definition !== undefined) {
      const atStart = definition.startOfInput ?? definition.char === "/";
      const placed = atStart ? index === 0 : index === 0 || isSpace(value[index - 1]);
      if (placed && (!sawSpace || definition.allowSpaces === true))
        return { definition, start: index, query: value.slice(index + 1, caret) };
      // A trigger character inside a word ("a/b", "me@host") is part of that word.
      if (!sawSpace) return undefined;
    }
    if (isSpace(character)) {
      sawSpace = true;
      if (!spacesAllowed) return undefined;
    }
  }
  return undefined;
}

/** What Core reads of a textarea while handling its events. */
interface CaretFields {
  selectionStart?: unknown;
}
const caretOf = (target: unknown, value: string) => {
  const start = (target as CaretFields | null | undefined)?.selectionStart;
  return typeof start === "number" ? start : value.length;
};

const NAVIGATION = new Set(["ArrowLeft", "ArrowRight", "Home", "End", "PageUp", "PageDown"]);

export function createPromptTriggerController(
  options: PromptTriggerOptions,
): PromptTriggerController {
  const ids = createIds("prompt-trigger", options.id);
  const text = aiTextFor(options);
  const schedule = options.scheduler ?? pageTimers;
  const closedContent = options.closedContent ?? "unmounted";
  const store = createStore<PromptTriggerState>({
    open: false,
    kind: undefined,
    query: "",
    start: -1,
    highlightedIndex: -1,
    position: undefined,
  });
  const matchers = new Map<
    PromptTriggerDefinition,
    ReturnType<typeof createItemMatcher<PromptTriggerItem>>
  >();
  /** Where the token ends: the caret when it was found. */
  let end = -1;
  /** The text the token was found in. */
  let source = "";
  /** A token closed with Escape or filled by a choice: it does not reopen while it stays. */
  let dismissed: { start: number; char: string } | undefined;
  let composing = false;
  let cancelAnnounce: (() => void) | undefined;
  let lastSaid: string | undefined;
  /** The textarea the trigger last heard from: where a chosen item is written by default. */
  let field: unknown;

  const definitions = () => usable(live(options.triggers));
  const getDefinition = () => {
    const { open, kind } = store.getState();
    return open ? definitions().find((each) => each.kind === kind) : undefined;
  };
  const getItems = (): readonly PromptTriggerItem[] => {
    const definition = getDefinition();
    if (definition === undefined || live(definition.loading ?? false)) return [];
    let match = matchers.get(definition);
    if (match === undefined) {
      match = createItemMatcher<PromptTriggerItem>();
      matchers.set(definition, match);
    }
    return match(
      live(definition.items),
      store.getState().query,
      definition.filter ?? labelContains,
    );
  };
  /** The highlighted item: the one moved to, else the first that can be chosen. */
  const current = () => {
    const items = getItems();
    const index = store.getState().highlightedIndex;
    const item = items[index];
    return item !== undefined && !item.disabled ? index : stepListboxHighlight(items, -1, 1);
  };
  const loading = () => {
    const definition = getDefinition();
    return definition !== undefined && live(definition.loading ?? false);
  };
  const getStatusText = () => {
    if (!store.getState().open) return "";
    if (loading()) return text("trigger.loading");
    return getItems().length === 0 ? text("trigger.empty") : "";
  };
  const resultText = () => {
    if (loading()) return text("trigger.loading");
    const count = getItems().length;
    return count === 0 ? text("trigger.empty") : text("trigger.results", { count });
  };

  const stopAnnouncing = () => {
    cancelAnnounce?.();
    cancelAnnounce = undefined;
  };
  /** Says the result count once typing has settled, and only when it says something new. */
  const announceSoon = () => {
    stopAnnouncing();
    cancelAnnounce = schedule(() => {
      cancelAnnounce = undefined;
      if (!store.getState().open) return;
      const said = resultText();
      if (said === lastSaid) return;
      lastSaid = said;
      announceThrough(options.announcer, "PromptTrigger", said);
    }, TRIGGER_ANNOUNCE_DELAY);
  };

  const close = () => {
    stopAnnouncing();
    lastSaid = undefined;
    end = -1;
    if (store.getState().open || store.getState().start !== -1)
      store.setState({
        open: false,
        kind: undefined,
        query: "",
        start: -1,
        highlightedIndex: -1,
        position: undefined,
      });
  };

  const detect = (value: string, caret: number) => {
    source = value;
    const found = findTriggerToken(definitions(), value, caret);
    if (found === undefined) {
      dismissed = undefined;
      close();
      return;
    }
    if (
      dismissed !== undefined &&
      (dismissed.start !== found.start || dismissed.char !== found.definition.char)
    )
      dismissed = undefined;
    if (dismissed !== undefined) {
      close();
      return;
    }
    end = caret;
    const state = store.getState();
    const { kind } = found.definition;
    if (
      state.open &&
      state.kind === kind &&
      state.start === found.start &&
      state.query === found.query
    )
      return;
    const opening = !state.open || state.kind !== kind || state.start !== found.start;
    store.setState({
      open: true,
      kind,
      query: found.query,
      start: found.start,
      // The first item that can be chosen, as the list opens and as the query narrows it.
      highlightedIndex: -1,
      position: opening ? undefined : state.position,
    });
    if (opening) lastSaid = undefined;
    options.onQueryChange?.(kind, found.query);
    announceSoon();
  };

  const highlight = (index: number) => {
    const item = getItems()[index];
    if (item === undefined || item.disabled) return;
    updateStore(store, { highlightedIndex: index });
  };

  const choose = (index: number): PromptEdit | undefined => {
    const definition = getDefinition();
    const item = getItems()[index];
    const { start } = store.getState();
    if (definition === undefined || item === undefined || item.disabled) return undefined;
    const tokenEnd = end;
    const value = source;
    dismissed = { start, char: definition.char };
    close();
    if (options.onSelect?.(definition.kind, item) === false) return undefined;
    return editText(
      value,
      { start, end: tokenEnd < start ? start + 1 : tokenEnd },
      item.insert ?? `${definition.char}${item.label} `,
    );
  };

  const chooseAndWrite = (index: number) => {
    const edit = choose(index);
    if (edit === undefined) return;
    if (options.write !== undefined) options.write(edit);
    else writeEdit(field, edit);
  };

  /** Keeps the textarea an event came from, for the writing and the placing. */
  const heard = (event: WeiUIEvent) => {
    if (event.currentTarget != null) field = event.currentTarget;
  };

  const detectFrom = (event: WeiUIEvent) => {
    heard(event);
    const value = fieldValue(event.currentTarget);
    if (value !== undefined) detect(value, caretOf(event.currentTarget, value));
    revealActive(event, activeDescendant);
  };

  const keydown = (event: WeiUIEvent) => {
    heard(event);
    if (!store.getState().open || composing || isComposingKey(event)) return;
    const definition = getDefinition();
    switch (event.key) {
      case "ArrowDown":
      case "ArrowUp": {
        prevent(event);
        const items = getItems();
        const next = stepListboxHighlight(
          items,
          current(),
          event.key === "ArrowDown" ? 1 : -1,
          live(options.loop ?? true),
        );
        if (next >= 0) updateStore(store, { highlightedIndex: next });
        revealActive(event, activeDescendant);
        return;
      }
      case "Enter": {
        // Never a send: the list has the Enter, with or without an item to take.
        prevent(event);
        const index = current();
        if (index >= 0) chooseAndWrite(index);
        else close();
        return;
      }
      case "Tab": {
        const index = current();
        if (index < 0 || (event as WeiUIEvent & { shiftKey?: unknown }).shiftKey === true) {
          close();
          return;
        }
        prevent(event);
        chooseAndWrite(index);
        return;
      }
      case "Escape": {
        prevent(event);
        const { start } = store.getState();
        if (definition !== undefined) dismissed = { start, char: definition.char };
        close();
        return;
      }
      case " ":
        if (definition?.allowSpaces !== true) close();
        return;
      default:
        return;
    }
  };

  const open = () => store.getState().open;
  const activeDescendant = () => {
    if (!open()) return undefined;
    const item = getItems()[current()];
    return item === undefined ? undefined : ids.part("option", item.value);
  };

  const place = (caret: Rect, popup: SizeLike, viewport: SizeLike) => {
    if (!open()) return;
    const anchor = {
      x: caret.left,
      y: caret.top,
      width: Math.max(caret.width, 1),
      height: caret.height,
    };
    const offset = 4;
    const padding = 8;
    const roomBelow =
      viewport.height - (caret.top + caret.height + offset) - padding >= popup.height;
    const roomAbove = caret.top - offset - padding >= popup.height;
    const placement = roomBelow || !roomAbove ? "bottom-start" : "top-start";
    const position = computeFloatingPosition(anchor, popup, {
      placement,
      offset,
      viewport,
      padding,
    });
    const before = store.getState().position;
    if (
      before?.x === position.x &&
      before.y === position.y &&
      before.placement === position.placement
    )
      return;
    updateStore(store, { position });
  };

  return {
    ...baseController(store),
    detect,
    close,
    highlight,
    choose,
    place,
    placeAt(popup) {
      if (!open() || field == null) return;
      const caret = (options.measureCaret ?? caretRect)(field);
      const box = popup as { getBoundingClientRect?: () => { width: number; height: number } };
      if (caret === undefined || typeof box?.getBoundingClientRect !== "function") return;
      const { width, height } = box.getBoundingClientRect();
      const view = (
        popup as { ownerDocument?: { defaultView?: { innerWidth: number; innerHeight: number } } }
      ).ownerDocument?.defaultView;
      place(
        caret,
        { width, height },
        { width: view?.innerWidth ?? 0, height: view?.innerHeight ?? 0 },
      );
    },
    getItem: (index) => getItems()[index],
    syncResults: () => {
      if (open() && resultText() !== lastSaid && cancelAnnounce === undefined) announceSoon();
    },
    getDefinition,
    getItems,
    getStatusText,
    getTextareaProps: () => ({
      attributes: {
        "aria-autocomplete": "list",
        "aria-haspopup": "listbox",
        "aria-controls": open() || closedContent === "hidden" ? ids.part("listbox") : undefined,
        "aria-activedescendant": activeDescendant(),
      },
      listeners: {
        keydown,
        input: (event) => {
          if (composing || (event as WeiUIEvent & { isComposing?: unknown }).isComposing === true)
            return;
          detectFrom(event);
        },
        keyup: (event) => {
          if (event.key !== undefined && NAVIGATION.has(event.key)) detectFrom(event);
        },
        click: detectFrom,
        blur: () => close(),
        compositionstart: () => {
          composing = true;
        },
        compositionend: (event) => {
          composing = false;
          detectFrom(event);
        },
      },
    }),
    getPopupProps: () => {
      const { position } = store.getState();
      const state = open() ? "open" : "closed";
      return {
        attributes: {
          ...semanticPart("prompt-trigger", "popup", { state }),
          id: ids.part("popup"),
          "data-kind": store.getState().kind,
          "data-placement": position?.placement,
          hidden: closedContent === "hidden" && !open() ? true : undefined,
        },
        // Client coordinates, from the left and top of the viewport whatever the writing direction.
        style:
          position === undefined
            ? undefined
            : { position: "fixed", left: `${position.x}px`, top: `${position.y}px` },
        listeners: {
          // A press inside the popup leaves focus, and the caret, in the textarea.
          mousedown: prevent,
        },
      };
    },
    getListboxProps: () => ({
      attributes: {
        ...semanticPart("prompt-trigger", "listbox"),
        id: ids.part("listbox"),
        role: "listbox",
        "aria-label": getDefinition()?.label,
      },
    }),
    getItemProps: (index) => {
      const item = getItems()[index];
      const disabled = item?.disabled ?? false;
      const highlighted = open() && index === current();
      return {
        attributes: {
          ...semanticPart("prompt-trigger", "item", { disabled, highlighted }),
          id: item === undefined ? undefined : ids.part("option", item.value),
          role: "option",
          "aria-selected": highlighted,
          "aria-disabled": disabled || undefined,
          "aria-labelledby": item === undefined ? undefined : ids.part("label", item.value),
          "aria-describedby": item?.description ? ids.part("description", item.value) : undefined,
        },
        listeners: {
          pointermove: () => {
            if (!disabled && index !== store.getState().highlightedIndex) highlight(index);
          },
          mousedown: prevent,
          click: () => {
            if (!disabled) chooseAndWrite(index);
          },
        },
      };
    },
    getItemLabelProps: (index) => {
      const item = getItems()[index];
      return {
        attributes: {
          ...semanticPart("prompt-trigger", "itemLabel"),
          id: item === undefined ? undefined : ids.part("label", item.value),
        },
      };
    },
    getItemDescriptionProps: (index) => {
      const item = getItems()[index];
      return {
        attributes: {
          ...semanticPart("prompt-trigger", "itemDescription"),
          id: item === undefined ? undefined : ids.part("description", item.value),
        },
      };
    },
    getStatusProps: () => ({
      attributes: {
        ...semanticPart("prompt-trigger", "status"),
        id: ids.part("status"),
        hidden: getStatusText() === "" ? true : undefined,
      },
    }),
  };
}
