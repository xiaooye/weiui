/*
 * The conversation's scrolling log. It stays at the newest message until the user scrolls away,
 * then offers "Jump to latest"; loads history upward without moving what the user sees; and is
 * one Tab stop, on a message, with the feed's keys. With no provider above it, it renders its own:
 * it owns the announcer and its live regions.
 */
import {
  asProp,
  attr,
  blueprint,
  call,
  el,
  element,
  emit,
  fallback,
  from,
  ifElse,
  list,
  listens,
  none,
  omit,
  prop,
  provided,
  slot,
  text,
} from "../../format";

export const messageList = blueprint({
  name: "MessageList",
  controller: "MessageList",
  entry: "ai",
  provider: "ai",
  options: {
    // Its `label` / `labelledBy`, else the `aria-label` / `aria-labelledby` written on it: the log's.
    label: from(fallback(prop("label"), attr("aria-label"))),
    labelledBy: from(fallback(prop("labelledBy"), attr("aria-labelledby"))),
    count: asProp({ required: true }),
    total: asProp(),
    moreHistory: asProp(),
    loadingHistory: asProp(),
    historyThreshold: asProp(),
    stickThreshold: asProp(),
    announce: from(fallback(prop("announce"), provided("announce"))),
    onLoadHistory: from(emit("loadHistory")),
    onStuckChange: from(emit("stuckChange")),
    onRequestVisible: from(emit("requestVisible")),
    onLeave: from(ifElse(listens("leave"), emit("leave"), none)),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    MessageList: {
      childrenDescription: "Messages displayed in the conversation list.",
      description:
        "Its content is the messages: a `Message` each, given its `index`. The `jumpToLatest` slot replaces the jump button's visible label.",
      tag: "div",
      part: "root",
      props: {
        label: {
          type: "string",
          optional: true,
          description:
            'The list\'s name. Without it, the `aria-label` written on the list; else "Conversation". Ignored with `labelledBy`.',
        },
        labelledBy: {
          type: "string",
          description:
            "The IDs of the elements that name the list, over `label`. Without it, the `aria-labelledby` written on the list.",
        },
        announce: {
          type: { oneOf: ["status", "sentences", "complete"] },
          optional: true,
          description:
            "How much of a response is spoken; the provider's when absent (the provider it renders is given it).",
        },
      },
      events: ["loadHistory", "stuckChange", "requestVisible", "leave"],
      effects: [
        // The scroller and the messages as they change size: Core says where the scroller goes.
        { while: true, run: call("observe", element("scroller"), element("content")) },
        // After the messages have rendered: what was added, at the end or as history.
        { follows: list(prop("count"), prop("loadingHistory")), run: call("sync") },
      ],
      children: [
        el("div", {
          part: "scroller",
          ref: "scroller",
          defaults: { "aria-describedby": attr("aria-describedby") },
          children: [
            el("div", {
              part: "content",
              ref: "content",
              children: [
                el("div", {
                  part: "historyStatus",
                  children: [text(call("getHistoryStatusText"))],
                }),
                slot(),
              ],
            }),
          ],
        }),
        el("button", {
          part: "jumpToLatest",
          children: [
            slot({ name: "jumpToLatest", fallback: [text(call("getJumpToLatestLabel"))] }),
          ],
        }),
      ],
    },
  },
  unrendered: {
    item: "Each Message puts it on its own root, for its place (the Message's `list` and `index`).",
  },
});
