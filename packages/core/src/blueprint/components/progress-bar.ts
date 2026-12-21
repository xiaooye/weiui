import {
  and,
  blueprint,
  concat,
  el,
  eq,
  fallback,
  get,
  ifElse,
  math,
  none,
  not,
  prop,
  provided,
  text,
  when,
} from "../format";

/** How far along a progress bar is, in percent of its maximum, held to 0–100. */
const percent = math(
  "min",
  100,
  math("max", 0, math("*", math("/", prop("value"), prop("max")), 100)),
);

export const progressBar = blueprint({
  name: "ProgressBar",
  parts: {
    ProgressBar: {
      description: "How far along a task is, or that it is under way.",
      tag: "div",
      class: [
        "wui-progress",
        { class: "wui-progress--{size}", when: not(eq(prop("size"), "md")) },
        { class: "wui-progress--{color}", when: not(eq(prop("color"), "primary")) },
        { class: "wui-progress--indeterminate", when: prop("indeterminate") },
        {
          class: "wui-progress--with-label",
          when: and(prop("showLabel"), not(prop("indeterminate"))),
        },
      ],
      props: {
        value: { type: "number", default: 0, description: "How far along it is." },
        max: { type: "number", default: 100, description: "The value when it is done." },
        size: { type: { oneOf: ["sm", "md", "lg"] }, default: "md", description: "Its height." },
        color: {
          type: { oneOf: ["primary", "success", "destructive", "warning"] },
          default: "primary",
          description: "Its colour.",
        },
        indeterminate: { type: "boolean", description: "Under way, how far unknown." },
        label: {
          type: "string",
          optional: true,
          description: "What a reader hears it named. Default: the strings table's.",
        },
        showLabel: { type: "boolean", description: 'Shows the percent ("42%") over the bar.' },
      },
      defaults: { role: "progressbar" },
      attrs: {
        "aria-valuenow": ifElse(prop("indeterminate"), none, prop("value")),
        "aria-valuemin": 0,
        "aria-valuemax": prop("max"),
        "aria-label": fallback(prop("label"), get(provided("strings", "progressBar"), "label")),
      },
      children: [
        el("div", {
          class: ["wui-progress__bar"],
          style: { "inline-size": ifElse(prop("indeterminate"), none, concat(percent, "%")) },
          children: [],
        }),
        when(and(prop("showLabel"), not(prop("indeterminate"))), [
          el("span", {
            class: ["wui-progress__label"],
            attrs: { "aria-hidden": "true" },
            children: [text(concat(math("round", percent), "%"))],
          }),
        ]),
      ],
    },
  },
});
