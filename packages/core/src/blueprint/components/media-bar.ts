/*
 * What plays, in one bar at the foot of an application: its cover, its name, how far it is and a few
 * buttons. A press on it opens the player, and a finger that swipes it sideways asks for the one
 * before or the next. Its line and its time go on by themselves: nothing renders as it plays. In an
 * AppShellDock a pull upwards opens the player as well (the dock's `onExpand`).
 */
import {
  asProp,
  attr,
  blueprint,
  call,
  defined,
  el,
  element,
  emit,
  fallback,
  from,
  ifElse,
  listens,
  method,
  type Node,
  none,
  not,
  or,
  prop,
  service,
  slot,
  slotted,
  text,
  use,
  when,
} from "../format";

const words: readonly Node[] = [
  el("span", {
    class: ["wui-media-bar__title"],
    children: [slot({ name: "title", fallback: [text(prop("title"))] })],
  }),
  when(or(slotted("description"), defined(prop("description"))), [
    el("span", {
      class: ["wui-media-bar__description"],
      children: [slot({ name: "description", fallback: [text(prop("description"))] })],
    }),
  ]),
];

export const mediaBar = blueprint({
  name: "MediaBar",
  controller: "MediaBar",
  options: {
    position: asProp(),
    duration: asProp(),
    rate: asProp(),
    onPrevious: from(ifElse(listens("previous"), emit("previous"), none)),
    onSeek: from(emit("seek")),
    onNext: from(ifElse(listens("next"), emit("next"), none)),
    direction: from(service("readDirection")),
  },
  parts: {
    MediaBar: {
      childrenDescription: "Its few buttons: play, the next one. Each keeps its own press.",
      description:
        "What plays, at the foot of an application, in an AppShellDock or anywhere. `onOpen` answers a press on it, `onPrevious` and `onNext` a swipe sideways; give buttons for them too, since not everyone can swipe.",
      tag: "div",
      part: "root",
      class: ["wui-media-bar"],
      props: {
        title: { type: "string", description: "What plays.", hostName: "media-title" },
        description: { type: "string", description: "Whose it is: a fainter line under it." },
        openLabel: {
          type: "string",
          description: 'What a press on it does, read after its name ("open the player").',
        },
        showTime: {
          type: "boolean",
          description: "How much has gone by and how long it is, where there is room.",
        },
      },
      events: ["open", "previous", "next", "seek"],
      defaults: { "aria-label": attr("aria-label") },
      effects: [
        { while: true, run: call("holdSwipe", element("words")) },
        {
          follows: ifElse(prop("showTime"), call("getRules"), none),
          run: call("holdTime", element("time")),
        },
      ],
      children: [
        el("div", {
          ref: "words",
          class: ["wui-media-bar__words"],
          children: [
            when(slotted("cover"), [
              el("div", { class: ["wui-media-bar__cover"], children: [slot({ name: "cover" })] }),
            ]),
            when(
              listens("open"),
              [
                el("button", {
                  class: ["wui-media-bar__open"],
                  attrs: { type: "button" },
                  on: { click: emit("open") },
                  children: [
                    ...words,
                    when(defined(prop("openLabel")), [
                      el("span", { class: ["wui-sr-only"], children: [text(prop("openLabel"))] }),
                    ]),
                  ],
                }),
              ],
              [el("div", { class: ["wui-media-bar__open"], children: words })],
            ),
          ],
        }),
        when(prop("showTime"), [
          el("div", {
            class: ["wui-media-bar__time"],
            children: [
              el("span", { ref: "time", children: [] }),
              el("span", { attrs: { "aria-hidden": "true" }, children: ["/"] }),
              el("span", { children: [text(call("getDurationText"))] }),
            ],
          }),
        ]),
        when(slotted(), [
          el("div", {
            attrs: { "data-part": "actions" },
            class: ["wui-media-bar__actions"],
            children: [slot()],
          }),
        ]),
        when(defined(prop("duration")), [
          el("div", {
            class: ["wui-media-bar__line"],
            children: [
              use("Slider", {
                props: {
                  variant: "line",
                  label: call("getProgressLabel"),
                  value: fallback(prop("position"), 0),
                  max: prop("duration"),
                  rate: fallback(prop("rate"), 0),
                  readOnly: not(listens("seek")),
                },
                on: { valueCommit: method("seek") },
              }),
            ],
          }),
        ]),
      ],
    },
  },
});
