import { blueprint, el, eq, ifElse, none, not, prop, slot, when } from "../format";

export const label = blueprint({
  name: "Label",
  parts: {
    Label: {
      childrenDescription: "Visible text associated with the labelled form control.",
      description: "A control's visible label.",
      tag: "label",
      class: [
        "wui-label",
        { class: "wui-label--{size}", when: not(eq(prop("size"), "md")) },
        { class: "wui-label--disabled", when: prop("disabled") },
      ],
      props: {
        required: { type: "boolean", description: 'Shows a required mark ("*") after the text.' },
        size: { type: { oneOf: ["sm", "md", "lg"] }, default: "md", description: "Its size." },
        disabled: { type: "boolean", description: "Dims it, for a disabled control." },
      },
      attrs: { "data-disabled": ifElse(prop("disabled"), "", none) },
      children: [
        slot(),
        when(prop("required"), [
          el("span", {
            class: ["wui-label__required"],
            attrs: { "aria-hidden": "true" },
            children: ["*"],
          }),
        ]),
      ],
    },
  },
});
