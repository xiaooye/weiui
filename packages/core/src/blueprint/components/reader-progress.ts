/*
 * The lowest line of a reader: which chapter, how far and what is left, and below it all of the
 * book as a thread that can be pulled.
 */
import { asProp, blueprint, call, defined, el, not, prop, text, when } from "../format";

export const readerProgress = blueprint({
  name: "ReaderProgress",
  controller: "ReaderProgress",
  options: {
    value: asProp({ required: true }),
    formatValue: asProp(),
    onSeek: asProp({ event: "seek-share", offeredIfHeard: true }),
    onPull: asProp({ event: "pull-share" }),
    step: asProp(),
  },
  parts: {
    ReaderProgress: {
      description:
        "The line at the foot of a reader: the chapter, how far it is, what is left, and all of the book as a thread to pull.",
      tag: "div",
      part: "root",
      class: ["wui-reader-progress", { class: "wui-reader-progress--quiet", when: prop("quiet") }],
      props: {
        chapter: { type: "string", description: "Which chapter it is." },
        remaining: {
          type: "string",
          description: 'What is left, in words ("12 minutes left in this chapter").',
        },
        quiet: {
          type: "boolean",
          description: "Only the thread is left: while the reader reads undisturbed.",
        },
      },
      children: [
        when(not(prop("quiet")), [
          el("div", {
            class: ["wui-reader-progress__words"],
            children: [
              el("span", {
                class: ["wui-reader-progress__chapter"],
                children: [
                  when(
                    defined(call("getPulledText")),
                    [text(call("getPulledText"))],
                    [text(prop("chapter"))],
                  ),
                ],
              }),
              when(defined(prop("remaining")), [
                el("span", {
                  class: ["wui-reader-progress__remaining"],
                  children: [text(prop("remaining"))],
                }),
              ]),
              el("span", {
                class: ["wui-reader-progress__share"],
                children: [text(call("getText"))],
              }),
            ],
          }),
        ]),
        when(
          call("canSeek"),
          [el("input", { part: "line", class: ["wui-reader-progress__line"] })],
          [el("div", { part: "line", class: ["wui-reader-progress__line"], children: [] })],
        ),
      ],
    },
  },
});
