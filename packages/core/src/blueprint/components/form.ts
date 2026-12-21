/*
 * A form that checks itself: on submit first, then each field again as it changes. Its `Field`s
 * with a `name` show the errors it finds (`context("Form")`); a failed submit focuses the first
 * invalid control and says politely how many problems there are. A `FormErrorSummary` in it lists
 * them as links.
 */
import {
  asProp,
  blueprint,
  call,
  each,
  el,
  fallback,
  from,
  get,
  item,
  prop,
  provided,
  slot,
  state,
  text,
} from "../format";

export const form = blueprint({
  name: "Form",
  controller: "FormValidation",
  // What a valid submit receives follows the schema given (React infers it).
  typeParameters: { Schema: { extends: "StandardSchemaV1 | undefined", default: "undefined" } },
  typeArguments: { Output: "FormOutput<Schema>" },
  options: {
    schema: asProp({ type: "Schema" }),
    nativeConstraints: asProp(),
    firstCheck: asProp(),
    values: asProp(),
    onValidSubmit: asProp(),
    onInvalidSubmit: asProp(),
    strings: from(provided("strings", "form")),
  },
  parts: {
    Form: {
      childrenDescription: "Fields, validation messages and submit controls in the form.",
      tag: "form",
      part: "root",
      class: ["wui-form"],
      children: [
        slot(),
        el("div", {
          part: "status",
          class: ["wui-sr-only"],
          children: [text(state("announcement"))],
        }),
      ],
    },
    FormErrorSummary: {
      description:
        "The errors of the enclosing `Form`, after a submit has failed: a heading and a link to each invalid control. Hidden while there are none.",
      tag: "div",
      part: "summary",
      class: ["wui-form-summary"],
      props: {
        title: {
          type: "string",
          description:
            "The heading; how many problems there are, by default. The `title` slot can stand in for it.",
        },
      },
      children: [
        el("p", {
          part: "summaryTitle",
          class: ["wui-form-summary__title"],
          children: [
            slot({
              name: "title",
              fallback: [text(fallback(prop("title"), call("getSummaryText")))],
            }),
          ],
        }),
        el("ul", {
          class: ["wui-form-summary__list"],
          children: [
            each(
              state("formErrors"),
              "message",
              [el("li", { children: [text(item("message"))] })],
              item("message"),
            ),
            each(
              call("getErrors"),
              "error",
              [
                el("li", {
                  children: [
                    el("a", {
                      part: "summaryLink",
                      args: [get(item("error"), "name")],
                      children: [text(get(item("error"), "message"))],
                    }),
                  ],
                }),
              ],
              get(item("error"), "name"),
            ),
          ],
        }),
      ],
    },
  },
});
