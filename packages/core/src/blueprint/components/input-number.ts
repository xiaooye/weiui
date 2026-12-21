/*
 * A number field: a spin button between its decrement and increment buttons, with what may stand
 * before and after the number. The keys and the buttons step it; what is typed is kept until focus
 * leaves. With a `name`, a hidden input gives its form the number.
 */
import {
  asModel,
  asProp,
  attr,
  blueprint,
  call,
  concat,
  context,
  defined,
  el,
  fallback,
  from,
  get,
  ifElse,
  invoke,
  none,
  prop,
  provided,
  slot,
  slotted,
  targetValue,
  when,
} from "../format";
import { formAnchor, formAnchorEffect, formValidity } from "./form-values";
import { formProps } from "./shared";

const affix = (name: string) =>
  when(slotted(name), [
    el("span", { class: ["wui-input-number__affix"], children: [slot({ name })] }),
  ]);

export const inputNumber = blueprint({
  name: "InputNumber",
  controller: "InputNumber",
  options: {
    min: asProp(),
    max: asProp(),
    step: asProp(),
    value: asModel({ current: call("getValue") }),
    disabled: asProp(),
    formatOptions: asProp(),
    formatValueText: asProp(),
    // Named by its owner's `aria-label`; in a field, by the field's label, through the input's ID.
    label: from(fallback(attr("aria-label"), ifElse(context("Field"), null, none))),
    labelledBy: from(attr("aria-labelledby")),
    describedBy: from(attr("aria-describedby")),
    inputId: from(get(invoke(get(context("Field"), "getIds")), "control")),
    // The locale it writes numbers in: its own, else its provider's.
    locale: from(fallback(prop("locale"), provided("locale"))),
  },
  parts: {
    InputNumber: {
      tag: "div",
      part: "root",
      class: ["wui-input-number"],
      props: {
        ...formProps,
        locale: {
          type: "string",
          description: "The locale it writes numbers in (BCP 47). Default: its provider's.",
        },
      },
      // The form hears of each change.
      effects: [formAnchorEffect(concat(call("getValue")))],
      children: [
        el("button", {
          part: "decrementTrigger",
          class: ["wui-input-number__btn"],
          children: ["−"],
        }),
        affix("prefix"),
        el("input", {
          part: "input",
          ref: "input",
          class: ["wui-input-number__input"],
          // Where a person types the number: its form's verdict shows there.
          validity: formValidity(prop("name")),
          // Core keeps what is typed, as it is typed.
          on: { input: call("input", targetValue) },
          // What a form reset shows, as Core goes back to the first number.
          properties: { defaultValue: call("format", fallback(prop("defaultValue"), 0)) },
          formReset: call("reset"),
          children: [],
        }),
        affix("suffix"),
        el("button", {
          part: "incrementTrigger",
          class: ["wui-input-number__btn"],
          children: ["+"],
        }),
        when(defined(prop("name")), [
          el("input", {
            attrs: {
              "data-wui-component": "input-number",
              "data-part": "hiddenInput",
              type: "hidden",
              name: prop("name"),
              form: prop("form"),
              value: concat(call("getValue")),
              disabled: prop("disabled"),
            },
            children: [],
          }),
        ]),
        formAnchor("input-number", {
          value: concat(call("getValue")),
          control: get(get(call("getInputProps"), "attributes"), "id"),
          required: prop("required"),
          disabled: prop("disabled"),
          form: prop("form"),
        }),
      ],
    },
  },
});
