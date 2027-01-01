/*
 * A multi-line text control, wrapped with its character count while it shows one. In a Field, it
 * takes its ID, description, validity and disabled state from the field. With `autosize` it grows
 * with its content: the page measures, Core's `fit` decides the height.
 */
import {
  asModel,
  asProp,
  attr,
  blueprint,
  call,
  concat,
  context,
  el,
  emit,
  fallback,
  from,
  ifElse,
  listens,
  measured,
  type Node,
  none,
  prop,
  targetValue,
  text,
  update,
  when,
} from "../format";

const looks = {
  size: { sm: "wui-input--sm", md: "", lg: "wui-input--lg" },
  variant: { field: "", bare: "wui-input--bare" },
};

const control: Node = el("textarea", {
  part: "textarea",
  ref: "textarea",
  class: ["wui-input", { class: "wui-textarea--with-count", when: prop("showCount") }],
  variants: looks,
  attrs: { value: call("getValue"), maxlength: prop("maxLength") },
  // Core takes what is typed from the input event; the owner hears of it here.
  on: { input: update("value", targetValue) },
  // What a form reset returns to; and, as the form resets, the count follows.
  properties: { defaultValue: fallback(prop("defaultValue"), "") },
  formReset: call("setValue", fallback(prop("defaultValue"), "")),
  children: [],
});

export const textarea = blueprint({
  name: "Textarea",
  controller: "Textarea",
  options: {
    value: asModel({ current: call("getValue") }),
    maxLength: asProp(),
    autosize: asProp(),
    minRows: asProp({ default: 2 }),
    maxRows: asProp({ default: 10 }),
    describedBy: from(attr("aria-describedby")),
    invalid: asProp({ optional: true }),
    disabled: asProp({ optional: true }),
    field: from(context("Field")),
    onEnter: from(ifElse(listens("enter"), emit("enter"), none)),
    onEscape: from(ifElse(listens("escape"), emit("escape"), none)),
  },
  parts: {
    Textarea: {
      variantDescriptions: {
        size: "Padding and typography scale of the textarea.",
        variant:
          "`field` has a frame of its own. `bare` is the text alone, for a panel that is all about it.",
      },
      events: ["enter", "escape"],
      forward: "textarea",
      ref: "textarea",
      defaultVariants: { size: "md", variant: "field" },
      props: {
        showCount: {
          type: "boolean",
          description: "Shows a character count: the length against `maxLength`, when given.",
        },
      },
      // Fitted to its content after each render, while it grows with it.
      measure: {
        read: "contentHeight",
        into: "fit",
        while: call("isAutosize"),
        style: { height: concat(measured("height"), "px"), "overflow-y": measured("overflowY") },
      },
      render: [
        when(
          prop("showCount"),
          [
            el("div", {
              part: "wrapper",
              class: ["wui-textarea-wrapper"],
              children: [
                control,
                el("span", {
                  part: "count",
                  class: ["wui-textarea__count"],
                  children: [text(call("getCountText"))],
                }),
              ],
            }),
          ],
          [control],
        ),
      ],
    },
  },
});
