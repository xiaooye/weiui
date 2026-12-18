import { blueprint, el, eq, fallback, get, ifElse, not, prop, provided, text } from "../format";

/** The width and height of a spinner of each size. */
const spinnerSize = ifElse(
  eq(prop("size"), "sm"),
  "16px",
  ifElse(eq(prop("size"), "lg"), "32px", "24px"),
);

export const spinner = blueprint({
  name: "Spinner",
  parts: {
    Spinner: {
      description: "Says that something is in progress, and how it is named to a reader.",
      tag: "div",
      class: [
        "wui-spinner",
        { class: "wui-spinner--{color}", when: not(eq(prop("color"), "default")) },
      ],
      props: {
        size: { type: { oneOf: ["sm", "md", "lg"] }, default: "md", description: "Its size." },
        label: {
          type: "string",
          description: "What a reader hears. Default: the strings table's `spinner.label`.",
        },
        color: {
          type: { oneOf: ["default", "primary", "success", "warning", "destructive"] },
          default: "default",
          description: "Its colour; `default` is the text's.",
        },
      },
      defaults: { role: "status" },
      attrs: {
        "aria-label": fallback(prop("label"), get(provided("strings", "spinner"), "label")),
      },
      style: { width: spinnerSize, height: spinnerSize },
      children: [
        el("span", {
          class: ["wui-sr-only"],
          children: [text(fallback(prop("label"), get(provided("strings", "spinner"), "label")))],
        }),
      ],
    },
  },
});
