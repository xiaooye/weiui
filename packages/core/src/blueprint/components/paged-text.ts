/*
 * A long text to read, as pages or as one scroll. The chapter that is read and those beside it are
 * on the page; what turns them, and what is marked in them, is Core's, and renders nothing.
 */
import {
  asProp,
  blueprint,
  call,
  defined,
  each,
  el,
  element,
  eq,
  get,
  item,
  list,
  slot,
  slotted,
  string,
  text,
  when,
} from "../format";

const chapter = item("chapter");
const block = item("block");
const selection = item("selected");
const kind = get(block, "kind");
const words = when(slotted(), [slot({ scope: { block } })], [text(get(block, "text"))]);
const paragraph = (tag: string, more: readonly string[] = []) =>
  el(tag, {
    part: "block",
    args: [block],
    class: ["wui-paged-text__block", ...more],
    children: [words],
  });

export const pagedText = blueprint({
  name: "PagedText",
  controller: "PagedText",
  exposes: ["turn", "goTo", "goToShare", "getPlace", "getProgress", "clearSelection"],
  options: {
    chapters: asProp({ required: true }),
    defaultPlace: asProp(),
    onPlaceChange: asProp({ event: "place-change" }),
    onProgress: asProp({ event: "reading-progress" }),
    onNeed: asProp({ event: "need-chapter" }),
    onPastEnd: asProp({ event: "past-end" }),
    layout: asProp({ default: "page" }),
    fontSize: asProp(),
    lineHeight: asProp(),
    fontFamily: asProp(),
    measure: asProp(),
    margin: asProp(),
    indent: asProp(),
    tapZones: asProp(),
    line: asProp(),
    onPress: asProp(),
    onMiddle: asProp({ event: "middle-press" }),
    marks: asProp(),
    onMarkPress: asProp({ event: "mark-press", offeredIfHeard: true }),
    hits: asProp(),
    hit: asProp(),
    pace: asProp(),
    speed: asProp(),
    paused: asProp(),
    spoken: asProp(),
    label: asProp(),
  },
  parts: {
    PagedText: {
      childrenDescription:
        "The words of one block, for its `block`, where they are more than its `text`: a link, a note. Its letters stay those of `text`, by which places and marks are counted.",
      description:
        "A long text to read, a chapter at a time, as pages, as two side by side or as one scroll. The place of the reader is kept through every change of its letters or its size.",
      tag: "div",
      part: "root",
      class: ["wui-paged-text", "wui-fills"],
      effects: [
        { while: true, beforePaint: true, run: call("observe", element("self")) },
        { follows: call("getRevision"), beforePaint: true, run: call("rendered") },
        { follows: call("getPacing"), run: call("setPacing") },
        { follows: call("getPainted"), beforePaint: true, run: call("paint") },
      ],
      children: [
        el("div", {
          part: "stage",
          class: ["wui-paged-text__stage"],
          children: [
            el("span", {
              class: ["wui-paged-text__probe"],
              attrs: {
                "aria-hidden": "true",
                "data-wui-component": "paged-text",
                "data-part": "probe",
              },
              children: ["国Ag"],
            }),
            el("div", {
              part: "track",
              class: ["wui-paged-text__track"],
              children: [
                each(
                  call("getChapters"),
                  "chapter",
                  [
                    el("section", {
                      part: "chapter",
                      args: [chapter],
                      class: ["wui-paged-text__chapter"],
                      children: [
                        el("div", {
                          part: "layer",
                          class: ["wui-paged-text__layer"],
                          children: [],
                        }),
                        el("div", {
                          part: "content",
                          args: [chapter],
                          class: ["wui-paged-text__content"],
                          kept: list(get(chapter, "id"), chapter, call("getDrawn", chapter)),
                          children: [
                            when(call("isTitled", chapter), [
                              el("h2", {
                                class: ["wui-paged-text__title"],
                                children: [text(get(chapter, "title"))],
                              }),
                            ]),
                            when(
                              defined(get(chapter, "blocks")),
                              [
                                each(
                                  get(chapter, "blocks"),
                                  "block",
                                  [
                                    when(
                                      eq(kind, "heading"),
                                      [paragraph("h3")],
                                      [
                                        when(
                                          eq(kind, "title"),
                                          [paragraph("h2", ["wui-paged-text__title"])],
                                          [
                                            when(
                                              eq(kind, "quote"),
                                              [paragraph("blockquote")],
                                              [
                                                when(
                                                  eq(kind, "line"),
                                                  [
                                                    el("hr", {
                                                      part: "block",
                                                      args: [block],
                                                      class: ["wui-paged-text__block"],
                                                    }),
                                                  ],
                                                  [
                                                    when(
                                                      eq(kind, "picture"),
                                                      [
                                                        el("figure", {
                                                          part: "block",
                                                          args: [block],
                                                          class: ["wui-paged-text__block"],
                                                          children: [
                                                            when(
                                                              slotted("picture"),
                                                              [
                                                                slot({
                                                                  name: "picture",
                                                                  scope: { block },
                                                                }),
                                                              ],
                                                              [
                                                                el("img", {
                                                                  part: "picture",
                                                                  args: [block],
                                                                  class: [
                                                                    "wui-paged-text__picture",
                                                                  ],
                                                                }),
                                                              ],
                                                            ),
                                                            when(defined(get(block, "text")), [
                                                              el("figcaption", {
                                                                class: ["wui-paged-text__caption"],
                                                                children: [
                                                                  text(get(block, "text")),
                                                                ],
                                                              }),
                                                            ]),
                                                          ],
                                                        }),
                                                      ],
                                                      [paragraph("p")],
                                                    ),
                                                  ],
                                                ),
                                              ],
                                            ),
                                          ],
                                        ),
                                      ],
                                    ),
                                  ],
                                  get(block, "id"),
                                ),
                              ],
                              [
                                when(
                                  get(chapter, "failed"),
                                  [
                                    el("button", {
                                      part: "retry",
                                      args: [chapter],
                                      class: ["wui-paged-text__retry"],
                                      children: [text(string("pagedText", "retry"))],
                                    }),
                                  ],
                                  [
                                    el("p", {
                                      class: ["wui-paged-text__loading"],
                                      attrs: { role: "status" },
                                      children: [text(call("getLoadingText"))],
                                    }),
                                  ],
                                ),
                              ],
                            ),
                          ],
                        }),
                      ],
                    }),
                  ],
                  get(chapter, "id"),
                ),
              ],
            }),
          ],
        }),
        when(slotted("selection"), [
          each(
            call("getSelection"),
            "selected",
            [
              el("div", {
                part: "selection",
                args: [selection],
                class: ["wui-paged-text__selection"],
                children: [slot({ name: "selection", scope: { selection } })],
              }),
            ],
            "selection",
          ),
        ]),
      ],
    },
  },
});
