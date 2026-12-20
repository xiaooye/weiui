import {
  asModel,
  asProp,
  blueprint,
  call,
  el,
  fallback,
  fixed,
  icon,
  item,
  list,
  model,
  prop,
  slot,
  state,
} from "../format";

export const accordion = blueprint({
  name: "Accordion",
  controller: "Accordion",
  options: {
    type: asProp({ default: "single" }),
    value: asModel({ current: state("expanded") }),
    closedContent: fixed(
      "inert",
      "Closed panels stay rendered and inert: the stylesheet collapses them, animated.",
    ),
  },
  parts: {
    Accordion: {
      tag: "div",
      part: "root",
      class: ["wui-accordion"],
      children: [slot({ scope: { value: model("value") } })],
    },
    AccordionItem: {
      tag: "div",
      part: "item",
      class: ["wui-accordion__item"],
      args: [prop("value"), prop("disabled")],
      props: {
        value: {
          type: "string",
          required: true,
          description: "The item's value, unique in its accordion.",
        },
        disabled: {
          type: "boolean",
          description: "Out of reach: its header is disabled, and the arrow keys pass over it.",
        },
        open: {
          type: "boolean",
          optional: true,
          description:
            "Opens or closes the item as it is given or changes, as a press on its header would: the accordion's value follows, and its owner hears of it.",
        },
      },
      // An item whose `open` its owner sets: Core opens or closes it.
      syncs: { setItemOpen: list(prop("value"), prop("open")) },
      provides: ["value", "disabled"],
      children: [slot({ scope: { open: call("isExpanded", prop("value")) } })],
    },
    AccordionTrigger: {
      childrenDescription:
        "Label of the accordion heading button, including optional decorative content.",
      tag: "button",
      part: "trigger",
      class: ["wui-accordion__trigger"],
      args: [item("value"), fallback(prop("disabled"), item("disabled"))],
      props: {
        disabled: {
          type: "boolean",
          optional: true,
          description: "Overrides the item's own `disabled`.",
        },
        headingLevel: {
          type: { oneOf: [1, 2, 3, 4, 5, 6] },
          default: 3,
          description: "The level of the heading around the header's button.",
        },
      },
      wrap: [{ tag: "h{headingLevel}" }],
      children: [
        slot(),
        el("span", {
          class: ["wui-accordion__icon"],
          attrs: { "aria-hidden": "true" },
          children: [icon("chevron-down")],
        }),
      ],
    },
    AccordionContent: {
      childrenDescription: "Body of the accordion panel, shown when its item is expanded.",
      tag: "div",
      part: "content",
      class: ["wui-accordion__content"],
      args: [item("value")],
      children: [el("div", { class: ["wui-accordion__content-inner"], children: [slot()] })],
    },
  },
});
