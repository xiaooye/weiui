/*
 * A slider: a track, its filled range, and one thumb per value (two for a range), each a `slider`
 * that the keys move. One component for both: given a number (or nothing) it is a single slider
 * that reports a number; given a list it has a thumb per value and reports the list (Core's
 * `SliderValue`; the component's `Value` follows what the consumer gives). Marks the consumer
 * writes (`SliderMark`) sit on the track. With a `name`, a hidden input gives its form the values,
 * joined with commas.
 *
 * As a `line` it is a player's: a thin line in the track, cut where a segment begins, with what
 * has arrived and what has played in it. The thumb is then the whole room around it, and the dot a
 * person sees stands beside the thumb, on its own.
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
  element,
  emit,
  eq,
  fallback,
  from,
  get,
  ifElse,
  invoke,
  listens,
  none,
  not,
  or,
  prop,
  service,
  slot,
  slotted,
  text,
  when,
} from "../format";
import { formAnchor, formAnchorEffect, formValidity } from "./form-values";

const line = eq(prop("variant"), "line");
const media = and(line, defined(prop("mediaTime")));
const valueAt = (index: number) => get(call("getValues"), String(index));

/** The thumb of the value at `index`, while there is one. */
const thumb = (index: number) =>
  when(defined(valueAt(index)), [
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
            children: [text(call("formatValue", fallback(valueAt(index), 0)))],
          }),
        ]),
      ],
    }),
  ]);

/** The same on a line: what takes the press and the focus, and the dot. */
const grip = (index: number) =>
  when(defined(valueAt(index)), [
    el("div", {
      part: "thumb",
      args: [index],
      class: ["wui-slider__grip"],
      validity: formValidity(prop("name")),
      children: [],
    }),
    el("div", { part: "handle", args: [index], class: ["wui-slider__handle"], children: [] }),
  ]);

/** What a line says above the pointer: the consumer's own, else its segment's name and its value. */
const pointed = call("getHintValue");
const segment = call("getSegmentLabel", pointed);
const hint = when(call("isHintShown"), [
  el("div", {
    part: "hint",
    class: ["wui-slider__hint"],
    children: [
      slot({
        name: "hint",
        scope: { value: pointed, label: segment },
        fallback: [
          el("div", {
            class: ["wui-slider__hint-text"],
            children: [
              when(defined(segment), [
                el("span", { class: ["wui-slider__hint-name"], children: [text(segment)] }),
              ]),
              when(prop("showTooltip"), [
                el("span", { children: [text(call("formatHint", pointed))] }),
              ]),
            ],
          }),
        ],
      }),
    ],
  }),
]);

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
    origin: asProp({ optional: true }),
    value: asModel({ current: call("getValue") }),
    // Given only where the consumer listens: a dragged thumb is then the slider's own to show.
    onValueCommit: from(ifElse(listens("valueCommit"), emit("valueCommit"), none)),
    disabled: asProp(),
    readOnly: asProp(),
    orientation: asProp(),
    variant: asProp(),
    buffered: asProp(),
    marks: asProp(),
    rate: asProp(),
    trackKey: asProp(),
    // Followed over a line only where something is shown for it.
    showHint: from(or(slotted("hint"), prop("showTooltip"))),
    // Its `label`, else the `aria-label` written on it: the thumbs' names, which Core tells apart.
    label: from(fallback(prop("label"), attr("aria-label"))),
    labelledBy: from(attr("aria-labelledby")),
    describedBy: from(attr("aria-describedby")),
    formatValueText: asProp(),
    formatHint: asProp(),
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
        { class: "wui-slider--line", when: line },
        { class: "wui-slider--media", when: media },
        {
          class: "wui-slider--vertical",
          when: and(eq(prop("orientation"), "vertical"), not(line)),
        },
      ],
      variants: {
        handle: { always: "", hover: "wui-slider--handle-hover", none: "wui-slider--handle-none" },
      },
      defaultVariants: { handle: "always" },
      variantDescriptions: {
        handle:
          "The dot at a line's value: `always` there, there on `hover` (and while it is dragged, or has the keyboard's focus), or `none`.",
      },
      style: {
        "--wui-slider-line": core("cssLength", prop("lineWidth")),
        "--wui-slider-dot": core("cssLength", prop("handleSize")),
      },
      props: {
        mediaTime: {
          type: { core: "(value: number) => string" },
          description:
            "在定位容器或 Image 图层底部叠放单值 line 滑块。传入时间格式化函数，指向、拖动或键盘聚焦时显示当前位置和总时长。读屏文字由 formatValueText 指定。",
        },
        lineWidth: {
          type: "string | number",
          description:
            "How thick a line is: pixels, or a CSS length. Default: 2 pixels, 4 for a finger.",
        },
        handleSize: {
          type: "string | number",
          description:
            "How large the dot at a line's value is: pixels, or a CSS length. Default: 8 pixels, 12 for a finger.",
        },
        label: {
          type: "string",
          description:
            "Names the slider; a slider of two thumbs names them its minimum and maximum. Without it, the `aria-label` written on the slider.",
        },
        showTooltip: {
          type: "boolean",
          description:
            "Shows the value above a thumb while it is focused or dragged; on a line, the value under the pointer, above it.",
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
      effects: [
        // The form hears of each change.
        formAnchorEffect(call("getValues")),
        // A line with a `rate` goes on by itself, until its owner says otherwise.
        { follows: call("getPace"), run: call("glide", element("self")) },
      ],
      dispose: "halt",
      children: [
        el("div", {
          part: "track",
          class: [
            { class: "wui-slider__track", when: not(line) },
            { class: "wui-slider__lane", when: line },
          ],
          children: [
            when(
              line,
              [
                el("div", {
                  part: "line",
                  class: ["wui-slider__line"],
                  children: [
                    when(defined(prop("buffered")), [
                      el("div", {
                        part: "buffered",
                        class: ["wui-slider__buffered"],
                        children: [],
                      }),
                    ]),
                    el("div", { part: "range", class: ["wui-slider__played"], children: [] }),
                  ],
                }),
              ],
              [el("div", { part: "range", class: ["wui-slider__fill"], children: [] })],
            ),
            slot(),
            when(
              line,
              [when(not(prop("readOnly")), [grip(0), grip(1)]), hint],
              [thumb(0), thumb(1)],
            ),
          ],
        }),
        when(media, [
          el("span", {
            class: ["wui-slider__clock"],
            attrs: { "aria-hidden": "true", dir: "ltr" },
            children: [
              text(invoke(prop("mediaTime"), fallback(valueAt(0), 0))),
              el("span", {
                class: ["wui-slider__duration"],
                children: [
                  text(" / "),
                  text(invoke(prop("mediaTime"), fallback(prop("max"), 100))),
                ],
              }),
            ],
          }),
        ]),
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
