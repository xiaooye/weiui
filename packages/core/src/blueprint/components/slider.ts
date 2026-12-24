/*
 * A slider: a track, its filled range, and one thumb per value (two for a range), each a `slider`
 * that the keys move. One component for both: given a number (or nothing) it is a single slider
 * that reports a number; given a list it has a thumb per value and reports the list (Core's
 * `SliderValue`; the component's `Value` follows what the consumer gives). Marks the consumer
 * writes (`SliderMark`) sit on the track. With a `name`, a hidden input gives its form the values,
 * joined with commas.
 */
import {
  and,
  asModel,
  asProp,
  attr,
  blueprint,
  call,
  core,
  defined,
  el,
  emit,
  eq,
  fallback,
  from,
  get,
  ifElse,
  listens,
  none,
  prop,
  service,
  slot,
  slotted,
  text,
  when,
} from "../format";
import { formAnchor, formAnchorEffect, formValidity } from "./form-values";

/** The thumb of the value at `index`, while there is one. */
const thumb = (index: number) => {
  const value = get(call("getValues"), String(index));
  return when(defined(value), [
    el("div", {
      part: "thumb",
      args: [index],
      class: ["wui-slider__thumb"],
      // Each thumb is where assistive technology meets the slider: its validity shows there.
      validity: formValidity(prop("name")),
      children: [
        when(and(prop("showTooltip"), call("isThumbActive", index)), [
          el("span", {
            part: "tooltip",
            class: ["wui-slider__tooltip"],
            children: [text(call("formatValue", fallback(value, 0)))],
          }),
        ]),
      ],
    }),
  ]);
};

export const slider = blueprint({
  name: "Slider",
  controller: "Slider",
  // A number in, a number out; a list in, a list out.
  typeParameters: { Value: { extends: "SliderValue", default: "number" } },
  typeArguments: { Value: "Value" },
  options: {
    min: asProp(),
    max: asProp(),
    step: asProp(),
    value: asModel({ current: call("getValue") }),
    // Given only where the consumer listens: a dragged thumb is then the slider's own to show.
    onValueCommit: from(ifElse(listens("valueCommit"), emit("valueCommit"), none)),
    disabled: asProp(),
    orientation: asProp(),
    // Its `label`, else the `aria-label` written on it: the thumbs' names, which Core tells apart.
    label: from(fallback(prop("label"), attr("aria-label"))),
    labelledBy: from(attr("aria-labelledby")),
    describedBy: from(attr("aria-describedby")),
    formatValueText: asProp(),
    // A pointer is placed against the track's box; right to left, the axis runs the other way.
    measure: from(service("measureElement")),
    direction: from(service("readDirection")),
  },
  parts: {
    Slider: {
      childrenDescription:
        "SliderMark parts and other custom content associated with the slider track.",
      tag: "div",
      part: "root",
      class: [
        "wui-slider",
        { class: "wui-slider--vertical", when: eq(prop("orientation"), "vertical") },
      ],
      props: {
        label: {
          type: "string",
          description:
            "Names the slider; a slider of two thumbs names them its minimum and maximum. Without it, the `aria-label` written on the slider.",
        },
        showTooltip: {
          type: "boolean",
          description: "Shows the value above a thumb while it is focused or dragged.",
        },
        name: {
          type: "string",
          description:
            "The name the values are submitted under with a form, joined with commas: a hidden input carries them.",
        },
        form: {
          type: "string",
          description:
            "The ID of the form the values are submitted with, when not the one it sits in.",
        },
      },
      events: ["valueCommit"],
      // The form hears of each change.
      effects: [formAnchorEffect(call("getValues"))],
      children: [
        el("div", {
          part: "track",
          class: ["wui-slider__track"],
          children: [
            el("div", { part: "range", class: ["wui-slider__fill"], children: [] }),
            slot(),
            thumb(0),
            thumb(1),
          ],
        }),
        when(defined(prop("name")), [
          el("input", {
            part: "hiddenInput",
            args: [prop("name")],
            attrs: { form: prop("form"), disabled: prop("disabled") },
            children: [],
          }),
        ]),
        // As React's: the form knows the values by an unnamed input that speaks for the slider.
        formAnchor("slider", {
          value: core("formValueText", call("getValues")),
          control: get(get(call("getRootProps"), "attributes"), "id"),
          disabled: prop("disabled"),
          form: prop("form"),
          // As its form resets, the value goes back to the first one.
          reset: call("syncValue", fallback(prop("defaultValue"), prop("min"), 0)),
        }),
      ],
    },
    SliderMark: {
      childrenDescription: "Visible label at the marked slider value.",
      description: "A mark on the track at `value`; its content, if any, is its label.",
      tag: "div",
      part: "mark",
      args: [prop("value")],
      class: ["wui-slider__mark"],
      props: {
        value: { type: "number", required: true, description: "Where on the track it stands." },
      },
      children: [
        when(slotted(), [el("span", { class: ["wui-slider__mark-label"], children: [slot()] })]),
      ],
    },
  },
});
