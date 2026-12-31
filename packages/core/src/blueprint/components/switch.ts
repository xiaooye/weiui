/*
 * A native checkbox input in the switch role, beside its label, with decorative labels in its
 * track (see `checkbox.ts`).
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  el,
  fixed,
  omit,
  or,
  slot,
  slotted,
  when,
} from "../format";
import { choiceField, choiceInput, choiceLabel, labelProp, settingProps } from "./shared";

const trackLabels = or(slotted("onLabel"), slotted("offLabel"));
const trackLabel = (name: "onLabel" | "offLabel", modifier: "on" | "off") =>
  when(slotted(name), [
    el("span", {
      class: ["wui-switch__track-label", `wui-switch__track-label--${modifier}`],
      attrs: { "aria-hidden": "true" },
      children: [slot({ name })],
    }),
  ]);

export const switchBlueprint = blueprint({
  name: "Switch",
  controller: "Choice",
  options: {
    component: fixed("switch", "The controller serves Checkbox and Switch."),
    control: fixed("input", "A native checkbox input in the switch role, which forms read."),
    checked: asModel({ current: call("isChecked") }),
    indeterminate: omit("A switch has no mixed state."),
    defaultIndeterminate: omit("A switch has no mixed state."),
    disabled: asProp({ optional: true }),
    invalid: asProp({ optional: true }),
    field: choiceField,
  },
  parts: {
    Switch: {
      variantDescriptions: {
        size: "Size of the switch track and thumb.",
      },
      tag: "div",
      part: "root",
      class: ["wui-switch", { class: "wui-switch--with-track-labels", when: trackLabels }],
      variants: { size: { sm: "wui-switch--sm", md: "", lg: "wui-switch--lg" } },
      defaultVariants: { size: "md" },
      forward: "input",
      props: { ...labelProp, wrap: settingProps.wrap },
      children: [
        el("span", {
          class: ["wui-switch__control"],
          children: [
            choiceInput("switch"),
            trackLabel("onLabel", "on"),
            trackLabel("offLabel", "off"),
          ],
        }),
        choiceLabel("switch", { checked: call("isChecked") }),
      ],
    },
  },
  unrendered: {
    hiddenInput: 'The native input serves forms itself (`control: "input"`).',
    description:
      "The switch stylesheet has no description (`packages/css/src/elements/switch.css`).",
    error: "The switch stylesheet has no error message (`packages/css/src/elements/switch.css`).",
  },
});
