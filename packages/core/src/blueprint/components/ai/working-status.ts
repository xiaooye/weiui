/*
 * "The model is working", honest that it cannot say how long: a status that holds only its label
 * (on the page from the first render, so a change is heard), a pulse and the elapsed seconds for
 * the eye. Its clock and reminders run while it is active; each new label is told to Core, which
 * spaces them out.
 */
import {
  asProp,
  blueprint,
  call,
  el,
  eq,
  ifElse,
  not,
  omit,
  prop,
  state,
  text,
  when,
} from "../../format";
import { rootNaming } from "../shared";

export const workingStatus = blueprint({
  name: "WorkingStatus",
  controller: "WorkingStatus",
  entry: "ai",
  options: {
    label: asProp({ optional: true }),
    active: asProp(),
    startedAt: asProp(),
    showElapsed: asProp(),
    remindEvery: asProp(),
    minLabelInterval: asProp(),
    now: omit("The page's clock, the default."),
    scheduler: omit("The page's timers, the default."),
  },
  parts: {
    WorkingStatus: {
      tag: "div",
      part: "root",
      active: { while: prop("active"), start: "start", stop: "stop" },
      syncs: { syncLabel: prop("label") },
      children: [
        el("span", { part: "indicator" }),
        el("span", {
          part: "status",
          defaults: rootNaming,
          children: [text(ifElse(call("isActive"), state("label"), ""))],
        }),
        when(not(eq(call("getElapsedText"), "")), [
          el("span", { part: "elapsed", children: [text(call("getElapsedText"))] }),
        ]),
      ],
    },
  },
});
