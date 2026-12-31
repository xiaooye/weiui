/*
 * A native checkbox input beside its label. The consumer's attributes and listeners go on the input
 * (`name`, `value`, `required`, `@change`), the element a form and a consumer address; `class` and
 * `style` on the root. In a Field, it takes the field's control ID, disabled state, validity and
 * describing IDs.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  context,
  core,
  defined,
  el,
  fallback,
  fixed,
  from,
  ifElse,
  none,
  or,
  prop,
  slot,
  slotted,
  text,
  when,
} from "../format";
import { choiceField, choiceInput, choiceLabel, labelProp, settingProps } from "./shared";

// `error` is a flag or a message: the message is shown and describes the input.
const message = core("messageOf", prop("error"));

/** It has a description: a prop or a slot. */
const described = or(slotted("description"), defined(prop("description")));

export const checkbox = blueprint({
  name: "Checkbox",
  controller: "Choice",
  options: {
    component: fixed("checkbox", "The controller serves Checkbox and Switch."),
    control: fixed("input", "A native checkbox input, which the browser toggles and forms read."),
    checked: asModel({ current: call("isChecked") }),
    indeterminate: asProp({ optional: true }),
    defaultIndeterminate: asProp(),
    disabled: asProp({ optional: true }),
    // The owner's verdict first; then, in a field, the field's; then this checkbox's own `error`.
    invalid: from(
      fallback(
        prop("invalid"),
        ifElse(defined(context("Field")), none, core("flagOf", prop("error"))),
      ),
    ),
    field: choiceField,
  },
  parts: {
    Checkbox: {
      variantDescriptions: {
        size: "Size of the checkbox indicator.",
        color: "Semantic color of the checked indicator.",
      },
      tag: "div",
      part: "root",
      class: ["wui-checkbox"],
      variants: {
        size: { sm: "wui-checkbox--sm", md: "", lg: "wui-checkbox--lg" },
        color: {
          primary: "",
          success: "wui-checkbox--color-success",
          warning: "wui-checkbox--color-warning",
          destructive: "wui-checkbox--color-destructive",
        },
      },
      defaultVariants: { size: "md", color: "primary" },
      forward: "input",
      props: {
        ...labelProp,
        wrap: settingProps.wrap,
        invalid: {
          type: "boolean",
          optional: true,
          description:
            "Marks the checkbox invalid. Without it, its Field's error state, else its own `error`.",
        },
        description: {
          type: "string",
          description:
            "Text under the label that describes the checkbox; the `description` slot can stand in for it.",
        },
        error: {
          type: "boolean | string",
          description:
            "Marks the checkbox invalid; a message is shown under the label and describes the checkbox.",
        },
      },
      children: [
        el("div", {
          class: ["wui-checkbox__row"],
          children: [
            choiceInput("checkbox", {
              description: described,
              error: defined(message),
            }),
            choiceLabel("checkbox", {
              checked: call("isChecked"),
              indeterminate: call("isIndeterminate"),
            }),
          ],
        }),
        when(described, [
          el("p", {
            part: "description",
            class: ["wui-checkbox__description"],
            children: [slot({ name: "description", fallback: [text(prop("description"))] })],
          }),
        ]),
        when(defined(message), [
          el("p", {
            part: "error",
            class: ["wui-checkbox__error"],
            children: [text(message)],
          }),
        ]),
      ],
    },
  },
  unrendered: {
    hiddenInput: 'The native input serves forms itself (`control: "input"`).',
  },
});
