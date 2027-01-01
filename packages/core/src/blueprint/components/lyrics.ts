/*
 * The words of a song, the line that is sung kept where the eye is. The lines are drawn once: Core
 * marks the one that is sung on the page, and the browser lights its words, so a song that plays
 * renders nothing again. The reader who scrolls is left where he is, with a button back.
 */
import {
  and,
  asProp,
  blueprint,
  call,
  defined,
  eachAt,
  el,
  element,
  emit,
  fallback,
  from,
  get,
  icon,
  ifElse,
  item,
  listens,
  type Node,
  none,
  not,
  prop,
  slot,
  state,
  string,
  text,
  when,
} from "../format";

const line = (key: string) => get(item("line"), key);
const words: readonly Node[] = [
  el("span", {
    class: ["wui-lyrics__text"],
    children: [
      when(
        defined(line("words")),
        [
          eachAt(
            line("words"),
            "word",
            "nth",
            [el("span", { part: "word", children: [text(get(item("word"), "text"))] })],
            fallback(get(item("word"), "id"), item("nth")),
          ),
        ],
        [text(line("text"))],
      ),
    ],
  }),
  when(defined(line("translation")), [
    el("span", {
      part: "translation",
      class: ["wui-lyrics__translation"],
      children: [text(line("translation"))],
    }),
  ]),
];

export const lyrics = blueprint({
  name: "Lyrics",
  controller: "Lyrics",
  exposes: ["resume"],
  options: {
    lines: asProp({ required: true }),
    position: asProp(),
    rate: asProp(),
    trackKey: asProp(),
    offset: asProp(),
    eye: asProp(),
    label: asProp(),
    onSeek: from(ifElse(listens("seek"), emit("seek"), none)),
    onFollowChange: from(emit("followChange")),
    foundLine: asProp(),
    onEyeLineChange: from(ifElse(listens("eyeLineChange"), emit("eyeLineChange"), none)),
  },
  parts: {
    Lyrics: {
      childrenDescription: "What stands over the lines: a note, who wrote them.",
      description:
        "The words of a song in the height it is given: the line that is sung stays where the eye is until the reader scrolls. It goes on by itself from `position` at `rate`: give it a new position only as the song starts, stops or jumps, and another `trackKey` for another song.",
      tag: "div",
      part: "root",
      class: [
        "wui-lyrics",
        { class: "wui-lyrics--lg", when: prop("large") },
        { class: "wui-lyrics--timed", when: call("isTimed") },
      ],
      props: {
        large: { type: "boolean", description: "Larger letters, for a page of their own." },
      },
      events: ["seek", "followChange", "eyeLineChange"],
      effects: [
        { while: true, run: call("watch", element("viewport")) },
        { follows: call("getRules"), run: call("sync") },
        { follows: prop("foundLine"), run: call("showFound") },
      ],
      children: [
        el("div", {
          part: "viewport",
          ref: "viewport",
          class: ["wui-lyrics__viewport"],
          children: [
            slot(),
            eachAt(
              prop("lines"),
              "line",
              "place",
              [
                when(
                  call("canSeek", item("line")),
                  [
                    el("button", {
                      part: "line",
                      args: [item("line")],
                      class: ["wui-lyrics__line"],
                      children: words,
                    }),
                  ],
                  [
                    el("div", {
                      part: "line",
                      args: [item("line")],
                      class: ["wui-lyrics__line"],
                      children: words,
                    }),
                  ],
                ),
              ],
              fallback(get(item("line"), "id"), item("place")),
            ),
          ],
        }),
        when(and(call("isTimed"), not(state("following"))), [
          el("button", {
            part: "resume",
            class: ["wui-lyrics__resume"],
            children: [
              el("span", { attrs: { "aria-hidden": "true" }, children: [icon("chevron-down")] }),
              el("span", { children: [text(string("lyrics", "resume"))] }),
            ],
          }),
        ]),
      ],
    },
  },
});
