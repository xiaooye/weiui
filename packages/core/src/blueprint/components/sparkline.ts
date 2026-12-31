/*
 * One series over time: how a price went, how many a day. Its line is an image in the markup, so a
 * server draws it and it stretches to its room. With `interactive` a press, a mouse over it or the
 * arrow keys read its points; with `onTargetChange` the dashed line of what is waited for is moved.
 */
import {
  and,
  asProp,
  blueprint,
  call,
  defined,
  el,
  emit,
  eq,
  from,
  ifElse,
  listens,
  none,
  not,
  prop,
  state,
  text,
  when,
} from "../format";

export const sparkline = blueprint({
  name: "Sparkline",
  controller: "Sparkline",
  options: {
    values: asProp({ required: true }),
    labels: asProp(),
    shape: asProp(),
    interactive: asProp(),
    target: asProp(),
    onTargetChange: from(ifElse(listens("targetChange"), emit("targetChange"), none)),
    targetStep: asProp(),
    targetSnap: asProp(),
    targetLabel: asProp(),
    floor: asProp(),
    bare: asProp(),
    label: asProp(),
    formatValue: asProp(),
  },
  parts: {
    Sparkline: {
      description:
        "One series over time as a small line, as wide as its room. Name it with `label`: a screen reader hears its first, last and lowest value.",
      tag: "div",
      part: "root",
      class: [
        "wui-sparkline",
        { class: "wui-sparkline--{color}", when: not(eq(prop("color"), "default")) },
        { class: "wui-sparkline--filled", when: prop("filled") },
        { class: "wui-sparkline--bare", when: prop("bare") },
      ],
      props: {
        height: { type: "number", default: 48, description: "How tall it is, in pixels." },
        color: {
          type: { oneOf: ["default", "primary", "success", "warning", "destructive"] },
          default: "default",
          description: "Its colour: how what it shows is.",
        },
        markLowest: { type: "boolean", description: "A ring at its lowest value." },
        filled: { type: "boolean", description: "A faint ground under its line." },
      },
      events: ["targetChange"],
      style: { "--wui-sparkline-height": prop("height") },
      children: [
        el("div", {
          part: "plot",
          class: ["wui-sparkline__plot"],
          children: [
            when(not(prop("bare")), [
              when(prop("markLowest"), [
                el("div", { part: "lowest", class: ["wui-sparkline__lowest"], children: [] }),
              ]),
              el("div", { part: "mark", class: ["wui-sparkline__mark"], children: [] }),
            ]),
          ],
        }),
        when(defined(state("point")), [
          el("div", {
            part: "readout",
            class: ["wui-sparkline__readout"],
            children: [el("span", { children: [text(call("getReadout"))] })],
          }),
        ]),
        when(and(call("hasTarget")), [
          el("div", {
            part: "target",
            class: ["wui-sparkline__target"],
            children: [
              el("span", {
                class: ["wui-sparkline__target-label"],
                children: [text(call("getTargetText"))],
              }),
            ],
          }),
        ]),
      ],
    },
  },
});
