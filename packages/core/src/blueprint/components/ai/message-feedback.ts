/*
 * Thumbs up and down on a response: a named group of two toggle buttons. Pressing the pressed one
 * again clears it. When a value asks for a reason the form appears after the buttons, announced,
 * and focus stays where it is; sending it thanks the user.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  each,
  el,
  emit,
  from,
  get,
  item,
  not,
  omit,
  slot,
  text,
  use,
  when,
} from "../../format";

const hidden = (method: string) => get(get(call(method), "attributes"), "hidden");

const thumb = (part: "up" | "down", glyph: string) =>
  el("button", {
    part,
    children: [
      el("span", {
        attrs: { "aria-hidden": "true" },
        children: [slot({ name: `${part}Icon`, fallback: [glyph] })],
      }),
    ],
  });

export const messageFeedback = blueprint({
  name: "MessageFeedback",
  controller: "MessageFeedback",
  entry: "ai",
  options: {
    value: asModel(),
    reasons: asProp(),
    askReasonFor: asProp(),
    comment: asProp(),
    onSubmit: from(emit("submit")),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    MessageFeedback: {
      childrenDescription: "Custom feedback content replacing the default reason controls.",
      description:
        'Its buttons are named "Good response" and "Bad response"; the `upIcon` and `downIcon` slots replace their icons, its content the reason form.',
      tag: "div",
      part: "root",
      events: ["submit"],
      children: [
        thumb("up", "👍"),
        thumb("down", "👎"),
        slot({ fallback: [use("MessageFeedbackReasons")] }),
        when(not(hidden("getThanksProps")), [
          el("p", { part: "thanks", children: [text(get(call("getTexts"), "thanks"))] }),
        ]),
      ],
    },
    MessageFeedbackReasons: {
      description:
        "The reason form: ready-made reasons as toggle buttons, a comment, and Send. Shown when asked for.",
      tag: "div",
      part: "form",
      when: not(hidden("getFormProps")),
      children: [
        el("p", {
          part: "reasonLabel",
          children: [text(get(call("getTexts"), "reasonLabel"))],
        }),
        when(get(call("getReasons"), "length"), [
          el("div", {
            part: "reasons",
            children: [
              each(
                call("getReasons"),
                "reason",
                [
                  el("button", {
                    part: "reason",
                    args: [get(item("reason"), "value")],
                    children: [text(get(item("reason"), "label"))],
                  }),
                ],
                get(item("reason"), "value"),
              ),
            ],
          }),
        ]),
        when(not(hidden("getCommentProps")), [el("textarea", { part: "comment" })]),
        el("button", { part: "submit", children: [text(get(call("getTexts"), "submit"))] }),
      ],
    },
  },
});
