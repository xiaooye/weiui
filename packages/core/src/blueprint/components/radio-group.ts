/*
 * Radios that share a name: each a native radio input beside its label. The group is one tab stop;
 * the arrow keys move and choose (Core's root `keydown`).
 */
import {
  asModel,
  asProp,
  attr,
  blueprint,
  call,
  defined,
  el,
  eq,
  fallback,
  from,
  get,
  model,
  or,
  prop,
  rootProp,
  service,
  slot,
  slotted,
  text,
  when,
} from "../format";
import { formAnchor, formAnchorEffect, formValidity } from "./form-values";
import { settingProps, wrapClasses } from "./shared";

const described = or(slotted("description"), defined(prop("description")));
/** What the radio says of itself to Core, besides its value. */
const radio = [
  prop("value"),
  {
    id: attr("id"),
    disabled: prop("disabled"),
    description: described,
    describedBy: attr("aria-describedby"),
  },
];

export const radioGroup = blueprint({
  name: "RadioGroup",
  controller: "RadioGroup",
  options: {
    name: asProp(),
    value: asModel(),
    orientation: asProp(),
    disabled: asProp(),
    required: asProp(),
    invalid: asProp(),
    // Right to left, the arrow keys walk the other way: Core asks the page.
    direction: from(service("readDirection")),
  },
  parts: {
    RadioGroup: {
      variantDescriptions: {
        size: "Size of the radio indicators in the group.",
      },
      tag: "div",
      part: "root",
      class: [
        "wui-radio-group",
        { class: "wui-radio-group--vertical", when: eq(prop("orientation"), "vertical") },
      ],
      variants: { size: { sm: "wui-radio-group--sm", md: "", lg: "wui-radio-group--lg" } },
      defaultVariants: { size: "md" },
      // A native reset puts the radios back where the page first had them: the group follows.
      formReset: call("syncValue", fallback(prop("defaultValue"), "")),
      // The group is where assistive technology meets the radios: their validity shows there.
      validity: formValidity(prop("name")),
      // The radios submit the value; the form hears of each change, and of the group.
      effects: [formAnchorEffect(fallback(model("value"), ""))],
      children: [
        slot({ scope: { value: model("value") } }),
        formAnchor("radio-group", {
          value: fallback(model("value"), ""),
          control: get(get(call("getRootProps"), "attributes"), "id"),
          disabled: prop("disabled"),
        }),
      ],
    },
    RadioGroupItem: {
      childrenDescription: "Visible label or custom content for this radio option.",
      tag: "div",
      class: ["wui-radio"],
      forward: "radio",
      props: {
        value: {
          type: "string",
          required: true,
          description: "The value the group takes when it is chosen.",
        },
        label: {
          type: "string",
          description: "The visible label; the default slot can stand in for it.",
        },
        wrap: settingProps.wrap,
        description: {
          type: "string",
          description:
            "Text under the label that describes the radio; the `description` slot can stand in for it.",
        },
        disabled: {
          type: "boolean",
          optional: true,
          description: "Out of reach. While absent, the radio follows the group.",
        },
      },
      children: [
        el("div", {
          class: ["wui-radio__row"],
          children: [
            el("input", {
              part: "item",
              ref: "radio",
              args: radio,
              class: ["wui-radio__input"],
              // What a form reset returns to: the radio checked at first.
              properties: { defaultChecked: eq(rootProp("defaultValue"), prop("value")) },
              children: [],
            }),
            when(or(slotted(), defined(prop("label"))), [
              el("label", {
                part: "label",
                args: radio,
                class: ["wui-radio__label", ...wrapClasses],
                children: [slot({ fallback: [text(prop("label"))] })],
              }),
            ]),
          ],
        }),
        when(described, [
          el("p", {
            part: "description",
            args: radio,
            class: ["wui-radio__description"],
            children: [slot({ name: "description", fallback: [text(prop("description"))] })],
          }),
        ]),
      ],
    },
  },
});
