/*
 * Message (docs/design/ai-components.md §6.2): one turn by one author, an `article` named by its
 * author, with its status and a slot for actions. It speaks the status of an assistant's response
 * (§4.2): "Responding", then "Response complete", "Response stopped" or "Response failed: …".
 * The first status it is told after mount is a baseline and says nothing, so history and
 * hydration are silent — unless the binding said the message `arrived()` live.
 */

import {
  baseController,
  type Controller,
  type Live,
  live,
  updateStore,
} from "../../controllers/shared";
import { mergeDOMProps, semanticPart, type WeiDOMProps } from "../../dom";
import { createIds } from "../../ids";
import { createStore } from "../../store";
import { type AnnounceMode, announceThrough } from "../announcer";
import type { MessagePart, MessageRole, MessageStatus } from "../model";
import { type AiControllerOptions, aiTextFor } from "../options";
import type { MessageListController } from "./message-list";

export interface MessageState {
  status: MessageStatus;
}

export interface MessageOptions extends AiControllerOptions {
  id: string;
  /** @remarks Conversation role of the message author: user, assistant, system or tool. */
  role: Live<MessageRole>;
  /** @remarks Message state, including streaming and errors.  @default "complete" */
  status?: Live<MessageStatus>;
  /** The author's name; `message.author.<role>` when absent. */
  authorName?: Live<string | undefined>;
  /** What went wrong, for the `error` status. */
  error?: Live<{ message: string } | undefined>;
  /** The list's announce mode (§4.2). @default "status" */
  announce?: Live<AnnounceMode>;
  /**
   * The list it is in: its root carries the list's props for its place (`index`), and `placed`
   * asks the list whether it arrived live.
   */
  list?: Live<MessageListController | undefined>;
  /** Its place among the list's loaded messages, from 0. */
  index?: Live<number | undefined>;
}

export interface MessageController extends Controller<MessageState> {
  /** Tells the message its status now; a change is announced (assistant only). */
  syncStatus(status: MessageStatus): void;
  /**
   * Says the message arrived live, appended to the conversation, rather than loaded as history:
   * its current status is spoken as a change from nothing. Once; before or after the first
   * `syncStatus`.
   */
  arrived(): void;
  /**
   * Once on the page, in its list: registers its ID with the list (WUI202 for one ID twice) and,
   * when the list says a message at its place arrived live, tells the list (`messageAppended`)
   * and says so itself (`arrived`). Gives back the unregister.
   */
  placed(): () => void;
  /**
   * Calls `listener` once the message has arrived live — at once when it already has (the text
   * inside it, spoken whole in the `"sentences"` and `"complete"` modes). Gives back the stop.
   */
  whenArrived(listener: () => void): () => void;
  /** The author's name as shown and read. */
  getAuthorName(): string;
  /** The visible text for `pending`, `stopped` and `error`; `undefined` otherwise. */
  getStatusText(): string | undefined;
  getRootProps(): WeiDOMProps;
  getAuthorProps(): WeiDOMProps;
  /** `image`: an `img` (`alt=""`), else a decorative element (`aria-hidden`). */
  getAvatarProps(image?: boolean): WeiDOMProps;
  getBodyProps(): WeiDOMProps;
  getStatusProps(): WeiDOMProps;
  getActionsProps(): WeiDOMProps;
  getTimeProps(dateTime?: string): WeiDOMProps;
}

/** How long an error's reason may be when it is spoken. */
const REASON_LENGTH = 160;

export function createMessageController(options: MessageOptions): MessageController {
  const ids = createIds("message", options.id);
  const text = aiTextFor(options);
  const store = createStore<MessageState>({ status: live(options.status ?? "complete") });
  let baseline = true;
  let arrivedOnce = false;
  /** The list was told it arrived (`messageAppended`). */
  let appendedOnce = false;
  const listeners = new Set<() => void>();

  const role = () => live(options.role);

  const speak = (from: MessageStatus | undefined, to: MessageStatus) => {
    if (role() !== "assistant" || from === to) return;
    const say = (words: string, priority: "polite" | "assertive" = "polite") =>
      announceThrough(options.announcer, "Message", words, { priority });
    switch (to) {
      case "streaming":
        say(text("announce.responding"));
        break;
      case "complete":
        say(text("announce.complete"));
        break;
      case "stopped":
        say(text("announce.stopped"));
        break;
      case "error": {
        const reason = live(options.error)?.message.trim() ?? "";
        const cut =
          reason.length > REASON_LENGTH ? `${reason.slice(0, REASON_LENGTH - 1)}…` : reason;
        say(
          cut === "" ? text("announce.error") : text("announce.errorWithReason", { reason: cut }),
          "assertive",
        );
        break;
      }
      case "pending":
        break;
    }
  };

  const getAuthorName = () => {
    const name = live(options.authorName)?.trim();
    return name === undefined || name === "" ? text(`message.author.${role()}`) : name;
  };

  const arrived = () => {
    // Before or after the baseline (a binding may sync the status first): once, at mount.
    if (arrivedOnce) return;
    arrivedOnce = true;
    baseline = false;
    speak(undefined, store.getState().status);
    for (const listener of [...listeners]) listener();
    listeners.clear();
  };

  const place = () => {
    const list = live(options.list);
    const index = live(options.index);
    return list === undefined || index === undefined ? undefined : { list, index };
  };

  return {
    ...baseController(store),
    syncStatus(status) {
      const before = store.getState().status;
      if (baseline) {
        baseline = false;
        updateStore(store, { status });
        return;
      }
      updateStore(store, { status });
      speak(before, status);
    },
    arrived,
    placed() {
      const list = live(options.list);
      if (list === undefined) return () => {};
      const unregister = list.register(ids.root);
      const at = place();
      // Placed again (a mount effect run twice, the element moved): its arrival counted once.
      if (!appendedOnce && at?.list.arrival(at.index)) {
        appendedOnce = true;
        at.list.messageAppended(role());
        arrived();
      }
      return unregister;
    },
    whenArrived(listener) {
      if (arrivedOnce) {
        listener();
        return () => {};
      }
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getAuthorName,
    getStatusText: () => {
      const status = store.getState().status;
      return status === "pending" || status === "stopped" || status === "error"
        ? text(`message.status.${status}`)
        : undefined;
    },
    getRootProps: () => {
      const status = store.getState().status;
      const at = place();
      const own: WeiDOMProps = {
        attributes: {
          ...semanticPart("message", "root", { state: status }),
          id: ids.root,
          "data-role": role(),
          "aria-labelledby": ids.part("author"),
          "aria-busy": status === "streaming" ? "true" : undefined,
        },
      };
      return at === undefined ? own : mergeDOMProps(own, at.list.getItemProps(at.index));
    },
    getAuthorProps: () => ({
      attributes: { ...semanticPart("message", "author"), id: ids.part("author") },
    }),
    getAvatarProps: (image = false) => ({
      attributes: {
        ...semanticPart("message", "avatar"),
        ...(image ? { alt: "" } : { "aria-hidden": "true" }),
      },
    }),
    getBodyProps: () => ({ attributes: semanticPart("message", "body") }),
    getStatusProps: () => ({
      attributes: semanticPart("message", "status", { state: store.getState().status }),
    }),
    getActionsProps: () => ({
      attributes: {
        ...semanticPart("message", "actions"),
        role: "group",
        "aria-label": text("message.actions"),
      },
    }),
    getTimeProps: (dateTime) => ({
      attributes: { ...semanticPart("message", "time"), datetime: dateTime },
    }),
  };
}

/**
 * A key for each of a message's parts, for a runtime to key their rendering by (the model gives
 * parts no id): a tool call's or result's `toolCallId`, a source's `sourceId`, else the part's
 * type and its place among the parts of that type (`text:0`, `file:1`). Stable while parts are
 * only added at the end; unique within the message.
 */
export function messagePartKeys(parts: readonly MessagePart[]): string[] {
  const counts = new Map<string, number>();
  const taken = new Set<string>();
  return parts.map((part) => {
    const ordinal = counts.get(part.type) ?? 0;
    counts.set(part.type, ordinal + 1);
    const own =
      part.type === "tool-call" || part.type === "tool-result"
        ? part.toolCallId
        : part.type === "source"
          ? part.sourceId
          : undefined;
    let key = `${part.type}:${own ?? ordinal}`;
    if (taken.has(key)) key = `${key}#${ordinal}`;
    taken.add(key);
    return key;
  });
}
