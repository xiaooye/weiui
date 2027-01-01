/*
 * A time picker: a field to type a time into, and a button beside it that pops up two lists, the
 * hours and the minutes. The minute chosen closes it. The time is `HH:mm`, in 24 hours, whatever
 * the locale shows, and goes to a form so, under `name`.
 */
import {
  asModel,
  asProp,
  attr,
  blueprint,
  call,
  defined,
  each,
  el,
  element,
  eq,
  fallback,
  from,
  get,
  icon,
  item,
  method,
  not,
  omit,
  prop,
  provided,
  state,
  targetValue,
  text,
  use,
  when,
} from "../format";
import { formAnchor, formAnchorEffect, formValidity } from "./form-values";

const value = fallback(call("getValue"), "");

const choices = (unit: "hour" | "minute") =>
  el("div", {
    part: "list",
    args: [unit],
    class: ["wui-time-picker__list"],
    children: [
      each(
        call("getChoices", unit),
        "choice",
        [
          el("button", {
            part: "option",
            args: [item("choice")],
            class: ["wui-time-picker__option"],
            children: [text(get(item("choice"), "label"))],
          }),
        ],
        get(item("choice"), "value"),
      ),
    ],
  });

export const timePicker = blueprint({
  name: "TimePicker",
  controller: "TimePicker",
  options: {
    value: asModel({ current: call("getValue") }),
    min: asProp(),
    max: asProp(),
    step: asProp(),
    clearable: asProp(),
    disabled: asProp(),
    readOnly: asProp(),
    label: from(fallback(prop("label"), attr("aria-label"))),
    labelledBy: from(attr("aria-labelledby")),
    describedBy: from(attr("aria-describedby")),
    placeholder: asProp(),
    now: omit("Now is the clock's: a test sets the clock, not the component."),
    // The provider's, unless the picker is given its own.
    locale: from(fallback(prop("locale"), provided("locale"))),
  },
  parts: {
    TimePicker: {
      description:
        "A time of day, typed into a field or chosen from a list of hours and one of minutes.",
      tag: "div",
      part: "root",
      class: ["wui-time-picker"],
      props: {
        label: {
          type: "string",
          description: "Names the field. Without it, the `aria-label` written on the picker.",
        },
        required: { type: "boolean", description: "The form is invalid while no time is chosen." },
        name: {
          type: "string",
          description: "The name the time is submitted under with a form, as `HH:mm`.",
        },
        form: {
          type: "string",
          description: "The ID of the form the time is submitted with, when not the one it is in.",
        },
        locale: {
          type: "string",
          description:
            "The BCP 47 locale it writes a time in, with 12 hours or 24. Default: the provider's.",
        },
      },
      effects: [formAnchorEffect(value)],
      focus: { apply: { when: not(eq(state("focusPending"), null)), call: "applyFocus" } },
      children: [
        el("div", {
          ref: "control",
          class: ["wui-time-picker__control"],
          children: [
            el("input", {
              part: "input",
              class: ["wui-time-picker__input"],
              attrs: { placeholder: call("getPlaceholder") },
              validity: formValidity(prop("name")),
              on: { input: call("input", targetValue) },
              children: [],
            }),
            when(call("canClear"), [
              el("button", {
                part: "clear",
                class: ["wui-time-picker__button"],
                children: [icon("close")],
              }),
            ]),
            el("button", {
              part: "trigger",
              class: ["wui-time-picker__button"],
              children: [icon("chevron-down")],
            }),
            when(defined(prop("name")), [
              el("input", {
                part: "hiddenInput",
                args: [prop("name")],
                attrs: { form: prop("form") },
                children: [],
              }),
            ]),
            formAnchor("time-picker", {
              value,
              control: get(get(call("getInputProps"), "attributes"), "id"),
              required: prop("required"),
              disabled: prop("disabled"),
              form: prop("form"),
              reset: call("reset"),
            }),
            when(call("isOpen"), [use("TimePickerContent")]),
          ],
        }),
      ],
    },
    TimePickerContent: {
      description: "The popup, which the time picker renders itself while open: its two lists.",
      tag: "div",
      part: "content",
      class: ["wui-time-picker__content"],
      layer: { anchor: element("control"), offset: 4, dismiss: method("close") },
      // The field and the buttons are the picker's own.
      outsidePress: [element("control")],
      children: [choices("hour"), choices("minute")],
    },
  },
});
