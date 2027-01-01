/*
 * Pictures as large as the window. It stands in a Dialog of `size="screen"`, which gives it the
 * window and the focus, or in any box with a height. What a gesture moves is moved by Core; what is
 * here is rendered as another picture is turned to.
 */
import {
  asModel,
  asProp,
  blueprint,
  call,
  core,
  defined,
  type Expr,
  each,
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
  or,
  prop,
  slot,
  slotted,
  text,
  when,
} from "../format";

const page = item("page");
const sheet = item("sheet");
const scopeOf = (of: Expr) => ({ item: get(of, "item"), index: get(of, "index") });

/** The place of one picture, the picture, and what lies exactly over it. */
const frame: Node = el("div", {
  part: "frame",
  args: [page],
  class: ["wui-media-viewer__frame"],
  children: [
    when(get(page, "near"), [
      when(
        slotted(),
        [slot({ scope: scopeOf(page) })],
        [
          when(
            call("isFailed", page),
            [
              el("button", {
                part: "retry",
                args: [page],
                class: ["wui-media-viewer__retry"],
                children: ["↻"],
              }),
            ],
            [
              el("img", {
                part: "picture",
                args: [page],
                class: ["wui-media-viewer__picture"],
              }),
            ],
          ),
        ],
      ),
      when(slotted("overlay"), [
        el("div", {
          class: ["wui-media-viewer__overlay"],
          children: [slot({ name: "overlay", scope: scopeOf(page) })],
        }),
      ]),
    ]),
  ],
});

const current = item("current");
const scope = scopeOf(current);
/** And which part of it is read, of how many. */
const placeScope = { ...scope, pane: call("getPane"), panes: call("getPanes") };

export const mediaViewer = blueprint({
  name: "MediaViewer",
  controller: "MediaViewer",
  exposes: ["goTo", "turn", "zoomTo", "close", "getPlace", "getScroller", "setChrome"],
  options: {
    items: asProp({ required: true }),
    at: asModel({ current: call("getAt") }),
    layout: asProp({ default: "single" }),
    rtl: asProp(),
    coverAlone: asProp(),
    preload: asProp(),
    panes: asProp(),
    scale: asModel(),
    stripStep: asProp(),
    stripSpeed: asProp(),
    paused: asProp(),
    overview: asModel({ current: call("isOverview") }),
    playing: asModel({ current: call("isPlaying") }),
    interval: asProp(),
    tapSides: asProp(),
    chrome: asModel({ current: call("isChrome") }),
    chromeDelay: asProp(),
    apart: asProp(),
    defaultPlace: asProp(),
    onPlaceChange: asProp({ event: "place-change" }),
    onTap: asProp(),
    quickTap: asProp(),
    onLargeChange: asProp({ event: "large-change" }),
    // Only a viewer whose owner listens can be pulled away.
    onClose: from(ifElse(listens("close"), emit("close"), none)),
    onPastEnd: asProp({ event: "past-end", offeredIfHeard: true }),
    origin: asProp(),
    label: asProp(),
  },
  parts: {
    MediaViewer: {
      childrenDescription:
        "What stands in the place of one picture, for its `item` and `index`: a picture of your own, a film. Without it, the item's `src`.",
      description:
        'Pictures as large as the window: fingers, wheel and keys make one larger, move it, turn to the next and pull it away. It stands in a Dialog of `size="screen"`.',
      tag: "div",
      part: "root",
      class: [
        "wui-media-viewer",
        "wui-fills",
        "dark",
        { class: "wui-media-viewer--framed", when: prop("framed") },
      ],
      style: {
        "--wui-media-viewer-row-gap": core("cssLength", prop("stripGap")),
        "--wui-media-viewer-start": core("cssLength", prop("stripStart")),
        "--wui-media-viewer-end": core("cssLength", prop("stripEnd")),
      },
      events: ["close"],
      props: {
        ambient: {
          type: "boolean",
          description:
            "Has a soft blur of the picture itself (its `thumbnail`) behind it, in place of the dark. The `ground` slot can stand in for what is blurred.",
        },
        framed: {
          type: "boolean",
          description:
            "On a large screen the picture stands between what lies over it, with room for that; one made larger still has all of it.",
        },
        stripGap: {
          type: "string | number",
          description: "The room between the pictures of a strip; a number is pixels.",
        },
        stripStart: {
          type: "string | number",
          description:
            "The room over the first picture of a strip, for the bar above; a number is pixels. Default: none, and with `framed` as tall as that bar.",
        },
        stripEnd: {
          type: "string | number",
          description:
            "The room under the last picture of a strip, for the bar below; a number is pixels. Default: 80, and with `framed` as tall as that bar.",
        },
        rail: {
          type: "boolean",
          description:
            "Shows a rail of small pictures, the one that is looked at in its middle: a finger or the wheel goes along all of them.",
        },
        scrubber: {
          type: "boolean",
          description: "Shows a line to go along all pictures on, for more than a few.",
        },
        pages: {
          type: "boolean",
          description: "Shows the button that opens the grid of all pictures.",
        },
        slideshow: {
          type: "boolean",
          description: "Shows the button that has it go on by itself.",
        },
      },
      effects: [
        { while: true, beforePaint: true, run: call("observe", element("self")) },
        { follows: call("getRevision"), beforePaint: true, run: call("rendered") },
        { follows: call("getPacing"), run: call("setPacing") },
        {
          while: call("isOverview"),
          beforePaint: true,
          run: call("observeOverview", element("overview")),
        },
      ],
      children: [
        el("div", {
          part: "backdrop",
          class: ["wui-media-viewer__backdrop"],
          children: [
            when(or(slotted("ground"), prop("ambient")), [
              each(
                call("getGrounds"),
                "behind",
                [
                  el("div", {
                    part: "ground",
                    args: [item("behind")],
                    class: ["wui-media-viewer__ground"],
                    children: [
                      when(
                        slotted("ground"),
                        [slot({ name: "ground", scope: scopeOf(item("behind")) })],
                        [
                          el("img", {
                            attrs: {
                              src: fallback(
                                get(get(item("behind"), "item"), "thumbnail"),
                                get(get(item("behind"), "item"), "src"),
                              ),
                              alt: "",
                              decoding: "async",
                            },
                            children: [],
                          }),
                        ],
                      ),
                    ],
                  }),
                ],
                get(item("behind"), "key"),
              ),
            ]),
          ],
        }),
        el("div", {
          part: "stage",
          class: ["wui-media-viewer__stage"],
          children: [
            when(
              call("isStrip"),
              [
                el("div", {
                  part: "column",
                  class: ["wui-media-viewer__column"],
                  children: [
                    el("div", {
                      part: "space",
                      args: ["before"],
                      class: ["wui-media-viewer__space"],
                      children: [],
                    }),
                    each(call("getPages"), "page", [frame], get(page, "key")),
                    el("div", {
                      part: "space",
                      args: ["after"],
                      class: ["wui-media-viewer__space"],
                      children: [],
                    }),
                  ],
                }),
              ],
              [
                el("div", {
                  part: "track",
                  class: ["wui-media-viewer__track"],
                  children: [
                    each(
                      call("getSheets"),
                      "sheet",
                      [
                        el("div", {
                          part: "slide",
                          args: [sheet],
                          class: ["wui-media-viewer__slide"],
                          children: [
                            el("div", {
                              part: "zoom",
                              args: [sheet],
                              class: ["wui-media-viewer__zoom"],
                              children: [
                                each(get(sheet, "pages"), "page", [frame], get(page, "key")),
                              ],
                            }),
                          ],
                        }),
                      ],
                      get(sheet, "key"),
                    ),
                  ],
                }),
              ],
            ),
          ],
        }),
        el("div", {
          class: ["wui-media-viewer__bar", "wui-media-viewer__bar--top"],
          children: [
            when(
              slotted("top"),
              [
                each(
                  call("getCurrent"),
                  "current",
                  [
                    el("div", {
                      class: ["wui-media-viewer__own"],
                      children: [slot({ name: "top", scope: placeScope })],
                    }),
                  ],
                  "current",
                ),
              ],
              [
                el("span", {
                  class: ["wui-media-viewer__count"],
                  attrs: { "aria-live": "polite" },
                  children: [
                    when(
                      slotted("count"),
                      [
                        each(
                          call("getCurrent"),
                          "current",
                          [
                            el("div", {
                              class: ["wui-media-viewer__own"],
                              children: [slot({ name: "count", scope: placeScope })],
                            }),
                          ],
                          "current",
                        ),
                      ],
                      [when(call("hasCount"), [text(call("getCountText"))])],
                    ),
                  ],
                }),
                when(slotted("actions"), [
                  each(
                    call("getCurrent"),
                    "current",
                    [
                      el("div", {
                        class: ["wui-media-viewer__actions"],
                        children: [slot({ name: "actions", scope })],
                      }),
                    ],
                    "current",
                  ),
                ]),
                when(prop("pages"), [
                  el("button", {
                    part: "pages",
                    class: ["wui-media-viewer__button"],
                    children: ["▦"],
                  }),
                ]),
                when(prop("slideshow"), [
                  el("button", {
                    part: "play",
                    class: ["wui-media-viewer__button"],
                    children: [when(call("isPlaying"), ["❚❚"], ["▶"])],
                  }),
                ]),
                when(listens("close"), [
                  el("button", {
                    part: "close",
                    class: ["wui-media-viewer__button"],
                    children: [icon("close")],
                  }),
                ]),
              ],
            ),
          ],
        }),
        when(not(call("isStrip")), [
          el("button", {
            part: "previous",
            class: ["wui-media-viewer__button", "wui-media-viewer__turn"],
            children: [icon("chevron-left")],
          }),
          el("button", {
            part: "next",
            class: [
              "wui-media-viewer__button",
              "wui-media-viewer__turn",
              "wui-media-viewer__turn--next",
            ],
            children: [icon("chevron-left")],
          }),
        ]),
        el("div", {
          class: ["wui-media-viewer__bar", "wui-media-viewer__bar--bottom"],
          children: [
            when(
              slotted("bottom"),
              [
                each(
                  call("getCurrent"),
                  "current",
                  [
                    el("div", {
                      class: ["wui-media-viewer__own"],
                      children: [slot({ name: "bottom", scope: placeScope })],
                    }),
                  ],
                  "current",
                ),
              ],
              [
                each(
                  call("getCurrent"),
                  "current",
                  [
                    when(or(slotted("caption"), defined(get(get(current, "item"), "caption"))), [
                      el("div", {
                        class: ["wui-media-viewer__caption"],
                        children: [
                          when(
                            slotted("caption"),
                            [slot({ name: "caption", scope })],
                            [text(get(get(current, "item"), "caption"))],
                          ),
                        ],
                      }),
                    ]),
                  ],
                  "current",
                ),
                when(prop("rail"), [
                  el("div", {
                    part: "rail",
                    class: ["wui-media-viewer__rail"],
                    children: [
                      el("div", {
                        class: ["wui-media-viewer__thumbs"],
                        children: [
                          each(
                            call("getThumbs"),
                            "small",
                            [
                              el("button", {
                                part: "thumb",
                                args: [item("small")],
                                class: ["wui-media-viewer__thumb"],
                                children: [
                                  when(
                                    slotted("thumb"),
                                    [slot({ name: "thumb", scope: scopeOf(item("small")) })],
                                    [
                                      when(
                                        defined(get(get(item("small"), "item"), "thumbnail")),
                                        [
                                          el("img", {
                                            attrs: {
                                              src: get(get(item("small"), "item"), "thumbnail"),
                                              alt: "",
                                              decoding: "async",
                                            },
                                            children: [],
                                          }),
                                        ],
                                        [text(mathNext(get(item("small"), "index")))],
                                      ),
                                    ],
                                  ),
                                ],
                              }),
                            ],
                            get(item("small"), "key"),
                          ),
                        ],
                      }),
                    ],
                  }),
                ]),
                when(prop("scrubber"), [
                  el("input", { part: "scrub", class: ["wui-media-viewer__scrub"] }),
                ]),
              ],
            ),
          ],
        }),
        when(call("isOverview"), [
          el("div", {
            part: "overview",
            ref: "overview",
            class: ["wui-media-viewer__overview"],
            children: [
              el("div", {
                part: "cells",
                class: ["wui-media-viewer__cells"],
                children: [
                  each(
                    call("getCells"),
                    "place",
                    [
                      el("button", {
                        part: "cell",
                        args: [item("place")],
                        class: ["wui-media-viewer__cell"],
                        children: [
                          when(
                            slotted("cell"),
                            [slot({ name: "cell", scope: scopeOf(item("place")) })],
                            [
                              when(defined(get(get(item("place"), "item"), "thumbnail")), [
                                el("img", {
                                  attrs: {
                                    src: get(get(item("place"), "item"), "thumbnail"),
                                    alt: "",
                                    decoding: "async",
                                  },
                                  children: [],
                                }),
                              ]),
                            ],
                          ),
                          el("span", {
                            class: ["wui-media-viewer__number"],
                            children: [text(call("getCellNumber", item("place")))],
                          }),
                        ],
                      }),
                    ],
                    get(item("place"), "key"),
                  ),
                ],
              }),
            ],
          }),
        ]),
      ],
    },
  },
});

function mathNext(index: Expr): Expr {
  return { $: "math", op: "+", args: [index, 1] };
}
