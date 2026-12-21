/*
 * The model's thinking, collapsed by default: a trigger named "Thinking" while it streams and
 * "Thought for 12 seconds" once done, and content rendered only while open, busy while it streams.
 * Its elapsed count ticks while it streams, in the page only. Put a StreamingText with `announce`
 * "off" in its content: reasoning is never announced.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  el,
  eq,
  fixed,
  get,
  not,
  omit,
  prop,
  slot,
  text,
  when,
} from "../../format";

export const reasoning = blueprint({
  name: "Reasoning",
  controller: "Reasoning",
  entry: "ai",
  options: {
    streaming: asProp(),
    startedAt: asProp(),
    duration: asProp(),
    redacted: asProp(),
    open: asModel(),
    closedContent: fixed("unmounted", "The content is rendered only while open."),
    now: omit("The page's clock, the default."),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    Reasoning: {
      childrenDescription: "Reasoning trigger and content parts.",
      tag: "div",
      part: "root",
      active: { while: prop("streaming"), start: "start", stop: "stop" },
    },
    ReasoningTrigger: {
      description:
        'Named "Thinking" while it streams, "Thought for 12 seconds" once done; the ticking count is for the eye.',
      tag: "button",
      part: "trigger",
      children: [
        text(call("getLabel")),
        when(not(eq(call("getElapsedText"), "")), [
          " ",
          el("span", { part: "elapsed", children: [text(call("getElapsedText"))] }),
        ]),
      ],
    },
    ReasoningContent: {
      childrenDescription: "Reasoning details displayed when the panel is expanded.",
      description: "The reasoning, rendered only while open; busy while it streams.",
      tag: "div",
      part: "content",
      when: call("isOpen"),
      children: [
        slot(),
        when(not(get(get(call("getRedactedProps"), "attributes"), "hidden")), [
          el("p", { part: "redacted", children: [text(call("getRedactedText"))] }),
        ]),
      ],
    },
  },
});
