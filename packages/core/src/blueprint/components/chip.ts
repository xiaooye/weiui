/*
 * A chip: a short label, a button when it is pressed (a filter), with a remove button when its
 * owner listens for `remove`. Removing it by its own focused remove button leaves focus beside it.
 */
import {
  and,
  blueprint,
  core,
  el,
  element,
  emit,
  fallback,
  get,
  ifElse,
  invoke,
  listens,
  type Node,
  none,
  not,
  own,
  prop,
  provided,
  setOwn,
  slot,
  slotted,
  when,
} from "../format";

/** What the chip shows: its icon and its label. */
const shown: Node[] = [
  when(slotted("icon"), [
    el("span", {
      class: ["wui-chip__icon"],
      attrs: { "aria-hidden": "true" },
      children: [slot({ name: "icon" })],
    }),
  ]),
  el("span", { ref: "label", class: ["wui-chip__label"], children: [slot()] }),
];

/** The remove button: beside the chip's own button, never inside it (no button in a button). */
const remove: Node[] = [
  when(and(listens("remove"), not(prop("disabled"))), [
    el("button", {
      class: ["wui-chip__remove"],
      attrs: {
        type: "button",
        "aria-label": invoke(get(provided("strings", "chip"), "remove"), own("label")),
      },
      // Focus on the remove button would go with the chip: it goes to the tab stop beside it.
      on: {
        click: core(
          "removeKeepingFocus",
          fallback(element("chip"), element("root")),
          emit("remove"),
        ),
      },
      children: ["×"],
    }),
  ]),
];

const classes = ["wui-chip", { class: "wui-chip--disabled", when: prop("disabled") }];

const variants = {
  color: {
    default: "",
    primary: "wui-chip--primary",
    success: "wui-chip--success",
    warning: "wui-chip--warning",
    destructive: "wui-chip--destructive",
  },
  size: { sm: "wui-chip--sm", md: "", lg: "wui-chip--lg" },
  variant: { filled: "", outlined: "wui-chip--outlined" },
};

const disabledAttrs = {
  "aria-disabled": ifElse(prop("disabled"), "true", none),
  "data-disabled": ifElse(prop("disabled"), "", none),
};

const clickable = listens("click");

export const chip = blueprint({
  name: "Chip",
  parts: {
    Chip: {
      variantDescriptions: {
        color: "Semantic color of the chip.",
        size: "Chip height, padding and typography scale.",
        variant: "Filled or outlined appearance of the chip.",
      },
      childrenDescription: "Visible chip label and optional icon.",
      forward: "root",
      props: {
        disabled: { type: "boolean", description: "Out of reach: no press and no remove button." },
      },
      defaultVariants: { color: "default", size: "md", variant: "filled" },
      events: ["remove"],
      // The remove button is named by the label's text, as it reads on the page.
      own: { label: "" },
      effects: [
        { afterRender: true, run: setOwn("label", core("textContentOf", element("label"))) },
      ],
      // Pressed (its owner listens for `click`), the chip is a span holding a button of its own,
      // which takes the consumer's props (`aria-pressed`, `onClick`), and the remove button beside
      // it: never a button in a button. Otherwise the chip is one span.
      render: [
        when(
          clickable,
          [
            el("span", {
              ref: "chip",
              class: [...classes, "wui-chip--clickable"],
              variants,
              attrs: disabledAttrs,
              children: [
                el("button", {
                  ref: "root",
                  class: ["wui-chip__action"],
                  attrs: { type: "button", disabled: prop("disabled") },
                  children: shown,
                }),
                ...remove,
              ],
            }),
          ],
          [
            el("span", {
              ref: "root",
              class: [...classes],
              variants,
              attrs: disabledAttrs,
              children: [...shown, ...remove],
            }),
          ],
        ),
      ],
    },
  },
});
