/*
 * A row of ready-made prompts, each a button and a Tab stop. Inside a PromptInput, "fill" writes
 * the chosen one into the textarea (undo takes it back) and focuses it; "send" sends it.
 */
import {
  asProp,
  blueprint,
  call,
  context,
  eachAt,
  emit,
  from,
  get,
  ifElse,
  item,
  listens,
  none,
  omit,
  prop,
  slot,
  text,
  use,
} from "../../format";

export const promptSuggestions = blueprint({
  name: "PromptSuggestions",
  controller: "PromptSuggestions",
  entry: "ai",
  options: {
    items: asProp({ required: true }),
    action: asProp(),
    label: asProp({ optional: true }),
    onSelect: from(ifElse(listens("select"), emit("select"), none)),
    prompt: from(context("PromptInput")),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    PromptSuggestions: {
      childrenDescription:
        "Custom suggestion controls replacing the default buttons generated from items.",
      description: "A named group; by default a PromptSuggestion for each item.",
      tag: "div",
      part: "root",
      events: ["select"],
      children: [
        slot({
          fallback: [
            eachAt(
              call("getItems"),
              "entry",
              "at",
              [use("PromptSuggestion", { props: { index: item("at") } })],
              get(item("entry"), "value"),
            ),
          ],
        }),
      ],
    },
    PromptSuggestion: {
      description: "One suggestion's button; its label by default.",
      tag: "button",
      part: "item",
      args: [prop("index")],
      props: {
        index: { type: "number", required: true, description: "Its place among the items." },
      },
      children: [slot({ fallback: [text(get(call("getItem", prop("index")), "label"))] })],
    },
  },
});
