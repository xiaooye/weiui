/*
 * A rating: a radio group of stars, each a radio named by the rating it gives. With a `name`, a
 * hidden input gives its form the rating.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  concat,
  defined,
  each,
  el,
  eq,
  fallback,
  from,
  get,
  ifElse,
  item,
  or,
  prop,
  service,
  slot,
  text,
  when,
} from "../format";
import { formAnchor, formAnchorEffect, formValidity } from "./form-values";
import { formProps } from "./shared";

const star = (key: string) => get(call("getItemState", item("star")), key);

export const rating = blueprint({
  name: "Rating",
  controller: "Rating",
  options: {
    max: asProp(),
    value: asModel({ current: call("getValue") }),
    disabled: asProp(),
    readOnly: asProp(),
    allowHalf: asProp(),
    allowClear: asProp(),
    label: asProp(),
    // A pointer is placed against a star's box; right to left, the stars run the other way.
    measure: from(service("measureElement")),
    direction: from(service("readDirection")),
  },
  parts: {
    Rating: {
      tag: "div",
      part: "root",
      class: ["wui-rating"],
      props: { ...formProps },
      // The stars are where assistive technology meets the rating: its validity shows there.
      validity: formValidity(prop("name")),
      // The form hears of each change.
      effects: [formAnchorEffect(call("getValue"))],
      children: [
        each(
          call("getItems"),
          "star",
          [
            el("button", {
              part: "item",
              args: [item("star")],
              class: ["wui-rating__star"],
              children: [
                slot({
                  name: "icon",
                  scope: {
                    star: item("star"),
                    filled: star("filled"),
                    half: star("half"),
                    hovered: star("hovered"),
                  },
                  fallback: [
                    text(ifElse(or(star("filled"), star("half"), star("hovered")), "★", "☆")),
                  ],
                }),
              ],
            }),
          ],
          item("star"),
        ),
        when(defined(prop("name")), [
          el("input", {
            attrs: {
              "data-wui-component": "rating",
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
        formAnchor("rating", {
          // A rating of 0 is no rating: a required one is missing while it is chosen.
          value: ifElse(eq(call("getValue"), 0), "", concat(call("getValue"))),
          control: get(get(call("getRootProps"), "attributes"), "id"),
          required: prop("required"),
          disabled: prop("disabled"),
          form: prop("form"),
          // As its form resets, a rating the owner does not hold goes back to the first one.
          reset: call("syncValue", fallback(prop("defaultValue"), 0)),
        }),
      ],
    },
  },
});
