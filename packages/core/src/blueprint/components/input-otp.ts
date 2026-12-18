/*
 * A one-time code: a group of one-character fields, filled from the first as a code is typed or
 * pasted. With a `name`, a hidden input gives its form the code, once it is whole.
 */
import {
  asModel,
  asProp,
  attr,
  blueprint,
  call,
  context,
  defined,
  each,
  el,
  from,
  generatedId,
  get,
  ifElse,
  item,
  math,
  prop,
  range,
  when,
} from "../format";
import { formAnchor, formAnchorEffect, formValidity } from "./form-values";
import { formProps } from "./shared";

const slotIndex = math("-", item("position"), 1);

/** Only a whole code counts as one. */
const code = ifElse(
  math("<", get(call("getValue"), "length"), call("getLength")),
  "",
  call("getValue"),
);

export const inputOTP = blueprint({
  name: "InputOTP",
  controller: "InputOTP",
  options: {
    length: asProp({ default: 6 }),
    // The group is what its form sends a person back to: it needs an ID.
    id: generatedId(),
    value: asModel({ current: call("getValue") }),
    pattern: asProp(),
    groups: asProp(),
    disabled: asProp(),
    onComplete: asProp(),
    // The group is named by its owner's `aria-label`, else by the label of the field it sits in.
    label: from(attr("aria-label")),
    field: from(context("Field")),
  },
  parts: {
    InputOTP: {
      tag: "div",
      part: "root",
      class: ["wui-input-otp"],
      props: { ...formProps },
      // The form hears of each change.
      effects: [formAnchorEffect(code)],
      children: [
        each(
          range(call("getLength")),
          "position",
          [
            el("input", {
              part: "slot",
              args: [slotIndex],
              class: ["wui-input-otp__slot"],
              // Each slot is where a person types the code: the code's validity shows on each (a
              // group takes no `aria-invalid`).
              validity: formValidity(prop("name")),
            }),
            when(call("hasSeparatorAfter", slotIndex), [
              el("span", {
                part: "separator",
                class: ["wui-input-otp__separator"],
                children: ["-"],
              }),
            ]),
          ],
          item("position"),
        ),
        when(defined(prop("name")), [
          el("input", {
            attrs: {
              "data-wui-component": "input-otp",
              "data-part": "hiddenInput",
              type: "hidden",
              name: prop("name"),
              form: prop("form"),
              value: code,
              disabled: prop("disabled"),
            },
            children: [],
          }),
        ]),
        // As its form resets, Core goes back to the first code.
        formAnchor("input-otp", {
          value: code,
          control: get(get(call("getRootProps"), "attributes"), "id"),
          required: prop("required"),
          disabled: prop("disabled"),
          form: prop("form"),
          reset: call("reset"),
        }),
      ],
    },
  },
});
