/*
 * MessageList (docs/design/ai-components.md §6.1): the conversation's scrolling log. It stays at
 * the newest message until the user scrolls away — and lets go the moment they do, before a
 * stream can pull the view back — offers a way back, and loads history upward without moving what
 * the user sees.
 *
 * The scroller is `flex-direction: column-reverse` (D8): its end is at `scrollTop` 0, so the first
 * paint is at the newest message with no script, and history added at the start moves nothing.
 * Distances are measured from the end (`distanceFromEnd = -scrollTop`). The binding measures and
 * Core answers with a `ScrollInstruction`; the keyboard is the APG feed's (D9) on a `log` of
 * `article`s, with one Tab stop.
 */

import {
  baseController,
  type Controller,
  type Live,
  live,
  updateStore,
} from "../../controllers/shared";
import { describeDiagnostic, warnOnce } from "../../diagnostics";
import {
  isPartElement,
  ownParts,
  type PartElement,
  partSelector,
  semanticPart,
  type WeiDOMProps,
  type WeiUIEvent,
} from "../../dom";
import { leaveElement } from "../../focus";
import { createIds } from "../../ids";
import { createStore } from "../../store";
import { type AnnounceMode, announceThrough } from "../announcer";
import type { MessageRole } from "../model";
import { type AiControllerOptions, aiTextFor } from "../options";

export interface MessageListState {
  /** Following the newest message. */
  stuck: boolean;
  /** Messages that arrived while released. */
  unseen: number;
  /** The message that is the list's one Tab stop. */
  activeIndex: number;
}

/** What the page says of the scroller, in pixels. */
export interface ScrollMetrics {
  /** How far the view is from the end: `-scrollTop` in the reversed scroller. */
  distanceFromEnd: number;
  scrollHeight: number;
  clientHeight: number;
}

/** Where the binding should put the scroller. */
export interface ScrollInstruction {
  distanceFromEnd: number;
  /** @default "auto" */
  behavior?: "auto" | "smooth";
}

export interface MessageListOptions extends AiControllerOptions {
  id: string;
  /** The list's name. @default "Conversation" (`messageList.label`); ignored with `labelledBy` */
  label?: Live<string | undefined>;
  /** The id of the element that names the list. */
  labelledBy?: Live<string | undefined>;
  /** How many messages are loaded. */
  count: Live<number>;
  /** How many messages the whole conversation has, when known. */
  total?: Live<number | undefined>;
  /** Whether earlier messages can still be loaded. @default false */
  moreHistory?: Live<boolean>;
  /** Whether earlier messages are being loaded now. @default false */
  loadingHistory?: Live<boolean>;
  /** How close to the start, in pixels, asks for history. @default 400 */
  historyThreshold?: number;
  /** How close to the end, in pixels, still counts as at the end. @default 48 */
  stickThreshold?: number;
  /** How much of a response is spoken (§4.2). @default "status" */
  announce?: Live<AnnounceMode>;
  /** Asks for earlier messages: once per approach to the start. */
  onLoadHistory?: () => void;
  onStuckChange?: (stuck: boolean) => void;
  /** For a virtualized list: render this message, before focus moves to it. */
  onRequestVisible?: (index: number) => void;
  /**
   * Ctrl+End / Ctrl+Home: moves focus out of the list, after or before it. Without it, focus goes
   * to the page's first tab stop after the list, or its last before it.
   */
  onLeave?: (direction: "before" | "after") => void;
}

export interface MessageListController extends Controller<MessageListState> {
  /** The scroller scrolled. */
  scrolled(metrics: ScrollMetrics): void;
  /** The user is about to scroll (wheel, touch, keys): toward the start lets go at once. */
  intent(direction: "toward-start" | "toward-end"): void;
  /** The next `resized` comes from history added at the start. */
  prepending(): void;
  /**
   * The content changed size: where the scroller should be now, or `null` to leave it. A change
   * at the start (the history status shown, changed or gone; history added) moves nothing, before
   * or after the `sync` that reports it.
   */
  resized(metrics: ScrollMetrics): ScrollInstruction | null;
  /** A message was added at the end: the user's own goes to the end; others count as unseen. */
  messageAppended(role: MessageRole): void;
  /** Back to the newest message. */
  jumpToLatest(): ScrollInstruction;
  /** Makes `index` the active message and focuses it, when the binding's event allows. */
  focusMessage(index: number, from?: unknown): void;
  /** Moves the active message by `delta`. */
  move(delta: number, from?: unknown): void;
  /**
   * After each render: reads `count` and `loadingHistory` and settles what changed — history
   * added at the start is announced and keeps the active message; the first call sets a
   * baseline.
   */
  sync(): void;
  /**
   * Whether a message that mounts now at `index` arrived live (not history, not first render):
   * asked before or after the `sync` that counted it, so a runtime may run either first.
   */
  arrival(index: number): boolean;
  /** Registers a message's ID; two alike report WUI202. Gives back the unregister. */
  register(id: string): () => void;
  /**
   * Follows the scroller's size and its content's, from now on: each change is handed to
   * `resized` and the instruction it answers is carried out; a `sync` that finds the start
   * changed takes the scroller's height then, so a change no resize reports is not taken for the
   * end's. Gives back the stop.
   */
  observe(scroller: unknown, content?: unknown): () => void;
  /** The `log`: its scroll, wheel, touch and key listeners tell Core where the user is going. */
  getScrollerProps(): WeiDOMProps;
  getRootProps(): WeiDOMProps;
  getContentProps(): WeiDOMProps;
  getItemProps(index: number): WeiDOMProps;
  getHistoryStatusProps(): WeiDOMProps;
  /** The text of the history status: loading, start of the conversation, or nothing. */
  getHistoryStatusText(): string;
  /** The jump button: hidden while stuck, named "Jump to latest" (with the unseen count). */
  getJumpToLatestProps(): WeiDOMProps;
  /** The jump button's name: "Jump to latest" or "Jump to latest, {count} new messages". */
  getJumpToLatestLabel(): string;
}

/** What a scroller holds, read when the binding asks. */
export function scrollMetricsOf(element: {
  scrollTop: number;
  scrollHeight: number;
  clientHeight: number;
}): ScrollMetrics {
  return {
    distanceFromEnd: Math.max(0, -element.scrollTop),
    scrollHeight: element.scrollHeight,
    clientHeight: element.clientHeight,
  };
}

/** Puts a reversed scroller where `instruction` says. */
export function applyScrollInstruction(
  element: {
    scrollTop: number;
    scrollTo?: (options: { top: number; behavior?: "auto" | "smooth" }) => void;
  },
  instruction: ScrollInstruction,
): void {
  const top = -instruction.distanceFromEnd;
  if (typeof element.scrollTo === "function")
    element.scrollTo({ top, behavior: instruction.behavior ?? "auto" });
  else element.scrollTop = top;
}

/** Whether the event's target is a field the keys belong to. */
function inEditable(event: WeiUIEvent): boolean {
  const target = event.target as
    | { localName?: string; isContentEditable?: boolean; type?: string }
    | null
    | undefined;
  if (target == null) return false;
  if (target.isContentEditable === true) return true;
  if (target.localName === "textarea" || target.localName === "select") return true;
  return (
    target.localName === "input" &&
    !["button", "checkbox", "radio", "submit", "reset", "image", "range", "color", "file"].includes(
      target.type ?? "",
    )
  );
}

const flag = (event: WeiUIEvent, key: "ctrlKey" | "metaKey" | "shiftKey" | "altKey") =>
  (event as WeiUIEvent & Record<string, unknown>)[key] === true;

export function createMessageListController(options: MessageListOptions): MessageListController {
  const ids = createIds("message-list", options.id);
  const text = aiTextFor(options);
  const count = () => Math.max(0, live(options.count));
  const moreHistory = () => live(options.moreHistory ?? false);
  const loadingHistory = () => live(options.loadingHistory ?? false);
  const stickThreshold = options.stickThreshold ?? 48;
  const historyThreshold = options.historyThreshold ?? 400;

  const store = createStore<MessageListState>({
    stuck: true,
    unseen: 0,
    activeIndex: Math.max(0, count() - 1),
  });

  /** The last distance from the end the page reported, or Core asked for. */
  let distance = 0;
  let lastHeight: number | undefined;
  let prependNext = false;
  /**
   * What the start held when `lastHeight` was taken: the history status, and how many messages.
   * A change there since is the start's, whichever of `resized` and `sync` the binding runs first.
   */
  let shown: { status: string; count: number } | undefined;
  /** The scroller `observe` follows: `sync` reads its height when the start changed. */
  let observed: { scrollTop: number; scrollHeight: number; clientHeight: number } | undefined;
  /** `prepending()` was called: the next added messages are history. */
  let prependAsked = false;
  /** Core's own scroll on its way: the distance it lands at, and whether it glides there. */
  let expected: { distance: number; smooth: boolean } | undefined;
  /** History was asked for on this approach to the start. */
  let historyAsked = false;
  let focusInside = false;
  let synced: { count: number; loading: boolean } | undefined;
  /** The places the last `sync` counted as appended at the end: arrivals not yet asked about. */
  let appended = new Set<number>();
  const registered = new Map<string, number>();

  const setStuck = (stuck: boolean) => {
    if (store.getState().stuck === stuck) return;
    updateStore(store, stuck ? { stuck, unseen: 0 } : { stuck });
    options.onStuckChange?.(stuck);
  };

  const askHistory = (metrics: ScrollMetrics) => {
    const fromStart = metrics.scrollHeight - metrics.clientHeight - metrics.distanceFromEnd;
    if (fromStart > historyThreshold) {
      historyAsked = false;
      return;
    }
    if (historyAsked || !moreHistory() || loadingHistory()) return;
    historyAsked = true;
    options.onLoadHistory?.();
  };

  const scrolled = (metrics: ScrollMetrics) => {
    distance = metrics.distanceFromEnd;
    askHistory(metrics);
    if (expected !== undefined) {
      const landed = Math.abs(metrics.distanceFromEnd - expected.distance) <= 1;
      // Core's own scroll: a glide passes through every distance on its way.
      if (landed || expected.smooth) {
        if (landed) expected = undefined;
        if (metrics.distanceFromEnd <= stickThreshold) setStuck(true);
        return;
      }
      expected = undefined;
    }
    setStuck(metrics.distanceFromEnd <= stickThreshold);
  };

  const intent = (direction: "toward-start" | "toward-end") => {
    if (direction !== "toward-start") return;
    expected = undefined;
    setStuck(false);
  };

  const instruct = (instruction: ScrollInstruction): ScrollInstruction => {
    expected = {
      distance: instruction.distanceFromEnd,
      smooth: instruction.behavior === "smooth",
    };
    distance = instruction.distanceFromEnd;
    return instruction;
  };

  const historyStatus = () =>
    loadingHistory()
      ? text("messageList.loadingHistory")
      : moreHistory()
        ? ""
        : text("messageList.historyStart");

  const startNow = () => ({ status: historyStatus(), count: count() });

  /**
   * Whether the start changed since `lastHeight` was taken: the history status shown, changed or
   * gone, or history added not yet synced (a binding may see the page resize before its `sync`).
   */
  const startMoved = () => {
    if (shown === undefined) return false;
    return (
      historyStatus() !== shown.status ||
      (count() > shown.count && synced !== undefined && (synced.loading || prependAsked))
    );
  };

  const resized = (metrics: ScrollMetrics): ScrollInstruction | null => {
    const growth = lastHeight === undefined ? 0 : metrics.scrollHeight - lastHeight;
    lastHeight = metrics.scrollHeight;
    const atStart = prependNext || startMoved();
    shown = startNow();
    if (atStart) {
      // Added at the start of a reversed scroller: what the user sees did not move.
      prependNext = false;
      distance = metrics.distanceFromEnd;
      return null;
    }
    if (store.getState().stuck)
      return metrics.distanceFromEnd === 0 ? null : instruct({ distanceFromEnd: 0 });
    if (growth === 0) return null;
    // Released: growth at the end would move the text being read; keep its distance from the start.
    return instruct({ distanceFromEnd: Math.max(0, distance + growth) });
  };

  const setActive = (index: number) => {
    const last = Math.max(0, count() - 1);
    updateStore(store, { activeIndex: Math.min(Math.max(0, index), last) });
  };

  /** Focuses message `index`, found from an element inside the list. */
  const focusFrom = (from: unknown, index: number) => {
    if (!isPartElement(from)) return;
    const root = from.closest(partSelector("message-list", "root"));
    if (!isPartElement(root)) return;
    const target = Array.from(
      root.querySelectorAll(`${partSelector("message", "root")}[aria-posinset="${index + 1}"]`),
    ).find(isPartElement) as PartElement | undefined;
    target?.focus();
  };

  const focusMessage = (index: number, from?: unknown) => {
    const last = count() - 1;
    if (last < 0) return;
    const target = Math.min(Math.max(0, index), last);
    options.onRequestVisible?.(target);
    setActive(target);
    if (from !== undefined) focusFrom(from, target);
  };

  const jumpToLatest = (): ScrollInstruction => {
    updateStore(store, { unseen: 0, activeIndex: Math.max(0, count() - 1) });
    setStuck(true);
    const reduced = options.reducedMotion?.() ?? false;
    return instruct({ distanceFromEnd: 0, behavior: reduced ? "auto" : "smooth" });
  };

  const sync = () => {
    const now = { count: count(), loading: loadingHistory() };
    const before = synced;
    synced = now;
    appended = new Set();
    if (before === undefined) {
      setActive(now.count - 1);
      const label = live(options.label);
      if (live(options.labelledBy) === undefined && label !== undefined && label.trim() === "")
        warnOnce(
          "WUI201",
          describeDiagnostic(
            "A MessageList has no accessible name",
            "leave `label` at its default, give it a name, or point `labelledBy` at a heading",
          ),
        );
      return;
    }
    if (!now.loading && before.loading) historyAsked = false;
    const added = now.count - before.count;
    const asked = prependAsked;
    prependAsked = false;
    const history = added > 0 && (before.loading || asked);
    // The start changed and no resize has taken it yet: its height is the start's, wherever the
    // binding's resize comes from, or whether one comes at all (a status swapped for one as tall).
    if (
      shown !== undefined &&
      (historyStatus() !== shown.status || (history && now.count !== shown.count))
    ) {
      if (observed === undefined) {
        // Not observed: the binding's next `resized` is the start's.
        if (history) prependNext = true;
      } else {
        const metrics = scrollMetricsOf(observed);
        lastHeight = metrics.scrollHeight;
        distance = metrics.distanceFromEnd;
        shown = startNow();
      }
    }
    if (history) {
      setActive(store.getState().activeIndex + added);
      announceThrough(
        options.announcer,
        "MessageList",
        text("messageList.historyLoaded", { count: added }),
      );
      return;
    }
    if (added > 0) {
      for (let index = before.count; index < now.count; index += 1) appended.add(index);
      const { activeIndex } = store.getState();
      if (activeIndex >= before.count - 1 && !focusInside) setActive(now.count - 1);
      return;
    }
    if (added < 0) setActive(store.getState().activeIndex);
  };

  const setSize = () => {
    const total = live(options.total);
    if (total !== undefined) return total;
    return moreHistory() ? -1 : count();
  };

  /** Out of the list: the owner's way, else the page's tab stop after (or before) it. */
  const leave = (direction: "before" | "after", from: unknown) => {
    if (options.onLeave !== undefined) {
      options.onLeave(direction);
      return;
    }
    if (!isPartElement(from)) return;
    const root = from.closest(partSelector("message-list", "root"));
    if (isPartElement(root)) leaveElement(root as unknown as Element, direction);
  };

  const onItemKey = (index: number) => (event: WeiUIEvent) => {
    if (event.defaultPrevented || inEditable(event)) return;
    const onMessage = event.target === event.currentTarget;
    const ctrl = flag(event, "ctrlKey") || flag(event, "metaKey");
    const handled = () => event.preventDefault?.();
    switch (event.key) {
      case "PageDown":
        handled();
        focusMessage(index + 1, event.currentTarget);
        return;
      case "PageUp":
        handled();
        focusMessage(index - 1, event.currentTarget);
        return;
      case "End":
        if (ctrl) {
          handled();
          leave("after", event.currentTarget);
        } else if (onMessage) {
          handled();
          focusMessage(count() - 1, event.currentTarget);
        }
        return;
      case "Home":
        if (ctrl) {
          handled();
          leave("before", event.currentTarget);
        } else if (onMessage) {
          handled();
          focusMessage(0, event.currentTarget);
        }
        return;
    }
  };

  const jumpLabel = () => {
    const unseen = store.getState().unseen;
    return unseen > 0
      ? text("messageList.jumpToLatestUnseen", { count: unseen })
      : text("messageList.jumpToLatest");
  };

  const touch = { y: undefined as number | undefined };
  const touchY = (event: WeiUIEvent) => {
    const touches = (event as WeiUIEvent & { touches?: ArrayLike<{ clientY: number }> }).touches;
    return touches?.[0]?.clientY;
  };

  return {
    ...baseController(store),
    scrolled,
    intent,
    prepending() {
      prependNext = true;
      prependAsked = true;
    },
    resized,
    messageAppended(role) {
      if (role === "user") {
        expected = undefined;
        setStuck(true);
        return;
      }
      if (!store.getState().stuck) updateStore(store, { unseen: store.getState().unseen + 1 });
    },
    jumpToLatest,
    focusMessage,
    move: (delta, from) => focusMessage(store.getState().activeIndex + delta, from),
    sync,
    arrival(index) {
      if (synced === undefined || synced.loading || prependAsked) return false;
      // Asked after the sync that counted it: once.
      if (appended.delete(index)) return true;
      return index >= synced.count;
    },
    register(messageId) {
      const seen = registered.get(messageId) ?? 0;
      registered.set(messageId, seen + 1);
      if (seen > 0)
        warnOnce(
          "WUI202",
          describeDiagnostic(
            `Two messages in one MessageList have the id "${messageId}"`,
            "give every message its own id (the message's id from your data)",
          ),
        );
      return () => {
        const left = (registered.get(messageId) ?? 1) - 1;
        if (left > 0) registered.set(messageId, left);
        else registered.delete(messageId);
      };
    },
    observe(scroller, content) {
      const element = scroller as {
        scrollTop: number;
        scrollHeight: number;
        clientHeight: number;
      } | null;
      if (element === null || typeof element !== "object") return () => {};
      observed = element;
      const forget = () => {
        if (observed === element) observed = undefined;
      };
      const measure = () => {
        const instruction = resized(scrollMetricsOf(element));
        if (instruction !== null) applyScrollInstruction(element, instruction);
      };
      measure();
      const Observer = (globalThis as { ResizeObserver?: typeof ResizeObserver }).ResizeObserver;
      if (typeof Observer !== "function") return forget;
      const observer = new Observer(measure);
      observer.observe(element as unknown as Element);
      if (content !== null && typeof content === "object")
        observer.observe(content as unknown as Element);
      return () => {
        observer.disconnect();
        forget();
      };
    },
    getRootProps: () => ({
      attributes: {
        ...semanticPart("message-list", "root", {
          state: store.getState().stuck ? "stuck" : "released",
        }),
        id: ids.root,
      },
    }),
    getScrollerProps: () => {
      const labelledBy = live(options.labelledBy);
      return {
        attributes: {
          ...semanticPart("message-list", "scroller"),
          id: ids.part("scroller"),
          role: "log",
          // Its messages are its Tab stop (the active one); the scroller is none of its own, as
          // Firefox makes a scroll container one.
          tabindex: -1,
          "aria-live": "off",
          "aria-label":
            labelledBy === undefined
              ? (live(options.label) ?? text("messageList.label"))
              : undefined,
          "aria-labelledby": labelledBy,
          "aria-busy": loadingHistory() ? "true" : undefined,
        },
        listeners: {
          scroll: (event) => {
            const target = event.currentTarget as
              | { scrollTop?: number; scrollHeight?: number; clientHeight?: number }
              | undefined;
            if (typeof target?.scrollTop !== "number") return;
            scrolled(
              scrollMetricsOf(
                target as { scrollTop: number; scrollHeight: number; clientHeight: number },
              ),
            );
          },
          wheel: (event) => {
            const deltaY = (event as WeiUIEvent & { deltaY?: number }).deltaY ?? 0;
            if (deltaY < 0) intent("toward-start");
            else if (deltaY > 0) intent("toward-end");
          },
          touchstart: (event) => {
            touch.y = touchY(event);
          },
          touchmove: (event) => {
            const y = touchY(event);
            // A finger dragging down pulls the content down: toward the start.
            if (y !== undefined && touch.y !== undefined && y > touch.y) intent("toward-start");
            touch.y = y;
          },
          keydown: (event) => {
            if (inEditable(event)) return;
            if (event.key === "PageUp" || event.key === "ArrowUp" || event.key === "Home")
              intent("toward-start");
          },
          focusin: () => {
            focusInside = true;
          },
          focusout: () => {
            focusInside = false;
          },
        },
      };
    },
    getContentProps: () => ({
      attributes: { ...semanticPart("message-list", "content"), id: ids.part("content") },
    }),
    getItemProps: (index) => ({
      attributes: {
        "aria-posinset": index + 1,
        "aria-setsize": setSize(),
        tabindex: index === store.getState().activeIndex ? 0 : -1,
      },
      listeners: {
        keydown: onItemKey(index),
        focus: (event) => {
          if (event.target === event.currentTarget) setActive(index);
        },
      },
    }),
    getHistoryStatusProps: () => ({
      attributes: { ...semanticPart("message-list", "historyStatus"), role: "status" },
    }),
    getHistoryStatusText: historyStatus,
    getJumpToLatestProps: () => ({
      attributes: {
        ...semanticPart("message-list", "jumpToLatest"),
        type: "button",
        "aria-label": jumpLabel(),
        "aria-controls": ids.part("scroller"),
        hidden: store.getState().stuck,
      },
      listeners: {
        click: (event) => {
          const button = event.currentTarget;
          const instruction = jumpToLatest();
          if (!isPartElement(button)) return;
          const root = button.closest(partSelector("message-list", "root"));
          if (!isPartElement(root)) return;
          const scroller = ownParts(root, "message-list", "scroller")[0] as unknown as
            | { scrollTop: number }
            | undefined;
          if (scroller !== undefined) applyScrollInstruction(scroller, instruction);
          const document = (button as { ownerDocument?: { activeElement?: unknown } })
            .ownerDocument;
          if (document?.activeElement === button) focusFrom(button, count() - 1);
        },
      },
    }),
    getJumpToLatestLabel: jumpLabel,
  };
}
