/*
 * How much of a budget is used: a meter whose value is read as text, with the level said in words
 * ("Almost full") as well as shown in color. New numbers are told to Core, which announces a level
 * crossed.
 */
import { asProp, blueprint, call, el, get, list, not, omit, prop, text, when } from "../../format";

export const usageMeter = blueprint({
  name: "UsageMeter",
  controller: "UsageMeter",
  entry: "ai",
  options: {
    used: asProp({ required: true }),
    max: asProp({ required: true }),
    label: asProp({ optional: true }),
    thresholds: asProp(),
    valueText: asProp({ optional: true }),
    compact: asProp(),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    UsageMeter: {
      tag: "div",
      part: "root",
      syncs: { syncUsage: list(prop("used"), prop("max")) },
      children: [
        el("span", { part: "label", children: [text(call("getLabel"))] }),
        el("span", { part: "track", children: [el("span", { part: "bar" })] }),
        el("span", { part: "value", children: [text(call("getValueText"))] }),
        when(not(get(get(call("getLevelProps"), "attributes"), "hidden")), [
          el("span", { part: "level", children: [text(call("getLevelText"))] }),
        ]),
      ],
    },
  },
});
