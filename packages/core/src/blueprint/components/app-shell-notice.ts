/*
 * What an application says at the edge of its dock: one line, with one button at most, that its
 * owner opens and closes. It is rendered with the page's toasts, over anything open; its words are
 * written into a region that was on the page before them (`update`), for a screen reader to say.
 */
import {
  asProp,
  blueprint,
  call,
  context,
  defined,
  el,
  element,
  emit,
  from,
  list,
  prop,
  text,
  when,
} from "../format";

const update = call("update", element("self"), element("words"), context("AppShell"));

export const appShellNotice = blueprint({
  name: "AppShellNotice",
  controller: "AppShellNotice",
  options: {
    open: asProp(),
    label: asProp(),
    action: asProp({ optional: true }),
    urgent: asProp(),
    above: asProp({ optional: true }),
    onAction: from(emit("action")),
    onHold: from(emit("hold")),
  },
  parts: {
    AppShellNotice: {
      description:
        "One line at the edge of the dock, in the middle of the content, or of the pane open over it. Keep it on the page, closed, and open it with its words: it keeps no time of its own.",
      tag: "div",
      part: "root",
      host: "toasts",
      class: ["wui-app-shell-notice"],
      events: ["action", "hold"],
      effects: [
        {
          follows: list(prop("open"), prop("label"), prop("action"), prop("urgent"), prop("above")),
          run: update,
        },
        // It may have been moved, or rendered anew where the toasts are.
        { afterRender: true, run: update },
      ],
      dispose: "release",
      children: [
        el("div", {
          part: "body",
          class: ["wui-app-shell-notice__body"],
          children: [
            el("span", { ref: "words", part: "words", children: [] }),
            when(defined(call("getAction")), [
              el("button", {
                part: "action",
                class: ["wui-app-shell-notice__action"],
                children: [text(call("getAction"))],
              }),
            ]),
          ],
        }),
      ],
    },
  },
});
