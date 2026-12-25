/*
 * A group of toggle buttons: one pressed at most (`single`, its value a string, `""` for none), or
 * any number (`multiple`, its value the list of pressed values). The group
 * is one tab stop; the arrow keys move between its buttons. With a `name`, a hidden input for each
 * pressed button gives its form its value; an unnamed one speaks for the group to the form (its
 * `required`, its reset), and the group shows the form's verdict.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  collected,
  eq,
  fallback,
  from,
  get,
  list,
  model,
  prop,
  service,
  slot,
} from "../format";
import {
  formAnchor,
  formAnchorEffect,
  formValidity,
  formValueProps,
  formValues,
} from "./form-values";

export const toggleGroup = blueprint({
  name: "ToggleGroup",
  controller: "ToggleGroup",
  options: {
    type: asProp({ default: "single" }),
    value: asModel({ current: call("getValue") }),
    deselectable: asProp(),
    disabled: asProp(),
    orientation: asProp(),
    label: asProp(),
    // With none pressed, the first button is the group's tab stop.
    firstItem: from(get(get(collected("ToggleGroupItem"), "0"), "value")),
    // Right to left, the arrow keys walk the other way: Core asks the page.
    direction: from(service("readDirection")),
  },
  parts: {
    ToggleGroup: {
      variantDescriptions: {
        variant:
          "`segmented`: buttons in a tray, a pressed one raised. `plain`: buttons on their own, a pressed one lightly tinted.",
        size: "Size of the toggle buttons in the group.",
        fullWidth: "All of the width it is given, which the buttons share.",
      },
      tag: "div",
      part: "root",
      class: [
        "wui-toggle-group",
        { class: "wui-toggle-group--vertical", when: eq(prop("orientation"), "vertical") },
      ],
      variants: {
        variant: { segmented: "", plain: "wui-toggle-group--plain" },
        size: { sm: "wui-toggle-group--sm", md: "", lg: "wui-toggle-group--lg" },
        fullWidth: { true: "wui-toggle-group--full-width", false: "" },
      },
      defaultVariants: { variant: "segmented", size: "md", fullWidth: false },
      props: formValueProps,
      // The group is where assistive technology meets the control: its validity shows there.
      validity: formValidity(prop("name")),
      effects: [formAnchorEffect(call("getPressed"))],
      collect: { parts: ["ToggleGroupItem"], into: "firstItem", by: "props", fields: ["value"] },
      children: [
        slot({ scope: { value: model("value") } }),
        formValues("toggle-group", call("getPressed"), prop("disabled")),
        formAnchor("toggle-group", {
          value: call("getPressed"),
          control: get(get(call("getRootProps"), "attributes"), "id"),
          required: prop("required"),
          disabled: prop("disabled"),
          form: prop("form"),
          // As its form resets, the buttons pressed at first are pressed again.
          reset: call("syncValue", fallback(prop("defaultValue"), list())),
        }),
      ],
    },
    ToggleGroupItem: {
      childrenDescription: "Visible label or icon of the toggle option.",
      tag: "button",
      part: "item",
      args: [prop("value"), prop("disabled")],
      class: ["wui-toggle-group__item"],
      props: {
        value: {
          type: "string",
          required: true,
          description: "The value it stands for in the group.",
        },
        disabled: { type: "boolean", description: "Out of reach, whatever the group says." },
      },
    },
  },
});
