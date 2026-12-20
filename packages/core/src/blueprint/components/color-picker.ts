/*
 * A color picker: a preview, a saturation-and-value area (a two-way slider), a hue slider and an
 * opacity slider, the output formats to choose from, a field that reads the color and takes a
 * typed one, a live region that says each change, and swatches. Inline, or (by its class) a
 * popover's content. The color goes to a form, as it is output, under `name`.
 */
import {
  and,
  asModel,
  asProp,
  blueprint,
  call,
  defined,
  each,
  el,
  empty,
  from,
  get,
  invoke,
  item,
  not,
  omit,
  prop,
  service,
  state,
  text,
  when,
} from "../format";
import { formAnchor, formAnchorEffect, formValidity } from "./form-values";

export const colorPicker = blueprint({
  name: "ColorPicker",
  controller: "ColorPicker",
  options: {
    value: asModel({ current: call("getValue") }),
    disabled: asProp(),
    label: asProp(),
    showAlpha: asProp(),
    defaultAlpha: asProp(),
    format: asProp(),
    onFormatChange: asProp(),
    swatches: asProp(),
    // A press on the area picks the color under it: the page measures the area for Core.
    measure: from(service("measureElement")),
    scheduler: omit(
      "The page's timers clear the announcement: the default, which a test replaces with fake timers.",
    ),
  },
  parts: {
    ColorPicker: {
      variantDescriptions: {
        variant: "Whether the picker appears inline or in a popover opened by its trigger.",
      },
      tag: "div",
      part: "root",
      class: ["wui-color-picker"],
      variants: { variant: { popover: "", inline: "wui-color-picker--inline" } },
      defaultVariants: { variant: "popover" },
      props: {
        showFormatToggle: {
          type: "boolean",
          description: "Offers the output formats (hex, rgb, hsl, oklch) as a group of radios.",
        },
        name: {
          type: "string",
          description: "The name the color is submitted under with a form, as it is output.",
        },
        form: {
          type: "string",
          description: "The ID of the form the color is submitted with, when not the one it is in.",
        },
      },
      // The announcement waiting to be cleared goes with it.
      dispose: "dispose",
      // The group is where assistive technology meets the color: its validity shows there.
      validity: formValidity(prop("name")),
      // The form hears of each change.
      effects: [formAnchorEffect(call("getOutput"))],
      children: [
        el("div", {
          part: "preview",
          class: [
            "wui-color-picker__preview",
            { class: "wui-color-picker__preview--checker", when: prop("showAlpha") },
          ],
          children: [],
        }),
        el("div", {
          part: "area",
          class: ["wui-color-picker__sv"],
          children: [
            when(call("getHsv"), [
              el("div", {
                part: "areaThumb",
                class: ["wui-color-picker__sv-thumb"],
                children: [],
              }),
            ]),
          ],
        }),
        el("input", {
          part: "slider",
          method: "getHueProps",
          class: ["wui-color-picker__hue"],
          children: [],
        }),
        when(prop("showAlpha"), [
          el("input", {
            part: "slider",
            method: "getAlphaProps",
            class: ["wui-color-picker__alpha"],
            children: [],
          }),
        ]),
        when(prop("showFormatToggle"), [
          el("div", {
            part: "formatGroup",
            class: ["wui-color-picker__format"],
            children: [
              each(
                call("getFormats"),
                "format",
                [
                  el("button", {
                    part: "format",
                    args: [item("format")],
                    class: ["wui-color-picker__format-btn"],
                    children: [text(invoke(get(item("format"), "toUpperCase")))],
                  }),
                ],
                item("format"),
              ),
            ],
          }),
        ]),
        el("input", {
          part: "input",
          class: ["wui-color-picker__input"],
          // Where a person types the color: its form's verdict shows there too.
          validity: formValidity(prop("name")),
          children: [],
        }),
        el("div", { part: "liveRegion", children: [text(state("announcement"))] }),
        when(and(defined(prop("swatches")), not(empty(prop("swatches")))), [
          el("div", {
            part: "swatchGroup",
            class: ["wui-color-picker__swatches"],
            children: [
              each(
                prop("swatches"),
                "color",
                [
                  el("button", {
                    part: "swatch",
                    args: [item("color")],
                    class: ["wui-color-picker__swatch"],
                    children: [],
                  }),
                ],
                item("color"),
              ),
            ],
          }),
        ]),
        when(defined(prop("name")), [
          el("input", {
            attrs: {
              "data-wui-component": "color-picker",
              "data-part": "hiddenInput",
              type: "hidden",
              name: prop("name"),
              form: prop("form"),
              value: call("getOutput"),
              disabled: prop("disabled"),
              "aria-hidden": "true",
            },
            children: [],
          }),
        ]),
        formAnchor("color-picker", {
          value: call("getOutput"),
          control: get(get(call("getRootProps"), "attributes"), "id"),
          disabled: prop("disabled"),
          form: prop("form"),
        }),
      ],
    },
  },
});
