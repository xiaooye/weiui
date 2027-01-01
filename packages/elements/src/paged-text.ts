// Generated from packages/core/src/blueprint/components/paged-text.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated b11c2432b595ecba
import {
  type PagedTextController,
  type PagedTextLayout,
  pagedTextStrings,
  type TextChapter,
  type TextMark,
  type TextPlace,
  type TextPlaceReason,
  type TextPress,
  type TextProgress,
  type TextSpan,
} from "@weiui/core";
import { createPagedTextController } from "@weiui/core/controllers";
import { effects } from "./runtime/effects.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  stateOf,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { entries, fill } from "./runtime/filled.js";
import { it } from "./runtime/item.js";
import { hear, ls } from "./runtime/listens.js";
import { binding } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, list, lit, slotted, text } from "./runtime/render.js";

/** The events `<wui-paged-text>` and its parts dispatch. */
export interface WuiPagedTextEventMap extends HTMLElementEventMap {
  /**
   * `onPlaceChange` as an event, for a page that sets no property: dispatched on its element each
   * time PagedText hands a place over, before the `onPlaceChange` set (if any) is called, with
   * the place and the fields of its reason as the detail; it bubbles.
   */
  "place-change": CustomEvent<{ place: TextPlace } & TextPlaceReason>;
  /**
   * `onProgress` as an event, for a page that sets no property: dispatched on its element each
   * time PagedText hands a progress over, before the `onProgress` set (if any) is called, with
   * the progress as the detail; it bubbles.
   */
  "reading-progress": CustomEvent<{ progress: TextProgress }>;
  /**
   * `onNeed` as an event, for a page that sets no property: dispatched on its element each time
   * PagedText hands a chapter over, before the `onNeed` set (if any) is called, with the chapter
   * as the detail; it bubbles.
   */
  "need-chapter": CustomEvent<{ chapter: string }>;
  /**
   * `onPastEnd` as an event, for a page that sets no property: dispatched on its element each
   * time PagedText hands a way over, before the `onPastEnd` set (if any) is called, with the way
   * as the detail; it bubbles.
   */
  "past-end": CustomEvent<{ way: 1 | -1 }>;
  /**
   * `onMiddle` as an event, for a page that sets no property: dispatched on its element each time
   * PagedText hands a press over, before the `onMiddle` set (if any) is called, with the press as
   * the detail; it bubbles.
   */
  "middle-press": CustomEvent<{ press: TextPress }>;
  /**
   * `onMarkPress` as an event, for a page that sets no property: dispatched on its element each
   * time PagedText hands a id over, before the `onMarkPress` set (if any) is called, with the id
   * as the detail; it bubbles.
   */
  "mark-press": CustomEvent<{ id: string }>;
}

/** PagedText's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "paged-text",
  root: {
    n: "PagedText",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-paged-text", "wui-fills"]);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            { m: ["div", "stage"], g: 1 },
            (node: Element) => {
              w(x, node, x.c.getStageProps?.(), ["wui-paged-text__stage"]);
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "3",
                { m: ["span", "probe"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-paged-text__probe"], {
                    a: {
                      "aria-hidden": "true",
                      "data-wui-component": "paged-text",
                      "data-part": "probe",
                    },
                  });
                },
                (pl: Place) => {
                  lit(x, pl, "4", "国Ag");
                },
              );
              el(
                x,
                pl,
                "5",
                { m: ["div", "track"], g: 1 },
                (node: Element) => {
                  w(x, node, x.c.getTrackProps?.(), ["wui-paged-text__track"]);
                },
                (pl: Place) => {
                  const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                    for (const v of list(of)) {
                      const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["chapter", v]]));
                      const k1 = JSON.stringify((it(x1, "chapter") as unknown as Dyn)?.id);
                      el(
                        x1,
                        pl,
                        `${k}.${k1}.7`,
                        { m: ["section", "chapter"], g: 1 },
                        (node: Element) => {
                          w(x1, node, x1.c.getChapterProps?.(it(x1, "chapter")), [
                            "wui-paged-text__chapter",
                          ]);
                        },
                        (pl: Place) => {
                          el(x1, pl, `${k}.${k1}.8`, { m: ["div", "layer"] }, (node: Element) => {
                            w(x1, node, x1.c.getLayerProps?.(), ["wui-paged-text__layer"]);
                          });
                          el(
                            x1,
                            pl,
                            `${k}.${k1}.9`,
                            { m: ["div", "content"], g: 1 },
                            (node: Element) => {
                              w(x1, node, x1.c.getContentProps?.(it(x1, "chapter")), [
                                "wui-paged-text__content",
                              ]);
                            },
                            (pl: Place) => {
                              if (x1.c.isTitled?.(it(x1, "chapter"))) {
                                el(
                                  x1,
                                  pl,
                                  `${k}.${k1}.11`,
                                  { m: ["h2"] },
                                  (node: Element) => {
                                    w(x1, node, undefined, ["wui-paged-text__title"]);
                                  },
                                  (pl: Place) => {
                                    text(
                                      x1,
                                      pl,
                                      `${k}.${k1}.12`,
                                      (it(x1, "chapter") as unknown as Dyn)?.title,
                                    );
                                  },
                                );
                              } else {
                              }
                              if ((it(x1, "chapter") as unknown as Dyn)?.blocks !== undefined) {
                                const each2 = (x: X, pl: Place, k: string, of: unknown): void =>
                                  entries(
                                    x,
                                    pl,
                                    k,
                                    list(of).map((v) => {
                                      const x2 = x.at(
                                        new Map<string, unknown>([...(x.i ?? []), ["block", v]]),
                                      );
                                      const k2 = JSON.stringify(
                                        (it(x2, "block") as unknown as Dyn)?.id,
                                      );
                                      return [
                                        k2,
                                        () => {
                                          if (
                                            ((it(x2, "block") as unknown as Dyn)
                                              ?.kind as unknown) === "heading"
                                          ) {
                                            el(
                                              x2,
                                              pl,
                                              `${k}.${k2}.16`,
                                              { m: ["h3", "block"], g: 1 },
                                              (node: Element) => {
                                                w(x2, node, x2.c.getBlockProps?.(it(x2, "block")), [
                                                  "wui-paged-text__block",
                                                ]);
                                              },
                                              (pl: Place) => {
                                                if (slotted(x2, "default")) {
                                                  fill(x2, pl, { block: it(x2, "block") });
                                                } else {
                                                  text(
                                                    x2,
                                                    pl,
                                                    `${k}.${k2}.19`,
                                                    (it(x2, "block") as unknown as Dyn)?.text,
                                                  );
                                                }
                                              },
                                            );
                                            hide(x2, [
                                              ["h2", "block"],
                                              ["blockquote", "block"],
                                              ["hr", "block"],
                                              ["figure", "block"],
                                              ["img", "picture"],
                                              ["p", "block"],
                                            ]);
                                          } else {
                                            if (
                                              ((it(x2, "block") as unknown as Dyn)
                                                ?.kind as unknown) === "title"
                                            ) {
                                              el(
                                                x2,
                                                pl,
                                                `${k}.${k2}.21`,
                                                { m: ["h2", "block"], g: 1 },
                                                (node: Element) => {
                                                  w(
                                                    x2,
                                                    node,
                                                    x2.c.getBlockProps?.(it(x2, "block")),
                                                    [
                                                      "wui-paged-text__block",
                                                      "wui-paged-text__title",
                                                    ],
                                                  );
                                                },
                                                (pl: Place) => {
                                                  if (slotted(x2, "default")) {
                                                    fill(x2, pl, { block: it(x2, "block") });
                                                  } else {
                                                    text(
                                                      x2,
                                                      pl,
                                                      `${k}.${k2}.24`,
                                                      (it(x2, "block") as unknown as Dyn)?.text,
                                                    );
                                                  }
                                                },
                                              );
                                              hide(x2, [
                                                ["blockquote", "block"],
                                                ["hr", "block"],
                                                ["figure", "block"],
                                                ["img", "picture"],
                                                ["p", "block"],
                                              ]);
                                            } else {
                                              if (
                                                ((it(x2, "block") as unknown as Dyn)
                                                  ?.kind as unknown) === "quote"
                                              ) {
                                                el(
                                                  x2,
                                                  pl,
                                                  `${k}.${k2}.26`,
                                                  { m: ["blockquote", "block"], g: 1 },
                                                  (node: Element) => {
                                                    w(
                                                      x2,
                                                      node,
                                                      x2.c.getBlockProps?.(it(x2, "block")),
                                                      ["wui-paged-text__block"],
                                                    );
                                                  },
                                                  (pl: Place) => {
                                                    if (slotted(x2, "default")) {
                                                      fill(x2, pl, { block: it(x2, "block") });
                                                    } else {
                                                      text(
                                                        x2,
                                                        pl,
                                                        `${k}.${k2}.29`,
                                                        (it(x2, "block") as unknown as Dyn)?.text,
                                                      );
                                                    }
                                                  },
                                                );
                                                hide(x2, [
                                                  ["hr", "block"],
                                                  ["figure", "block"],
                                                  ["img", "picture"],
                                                  ["p", "block"],
                                                ]);
                                              } else {
                                                if (
                                                  ((it(x2, "block") as unknown as Dyn)
                                                    ?.kind as unknown) === "line"
                                                ) {
                                                  el(
                                                    x2,
                                                    pl,
                                                    `${k}.${k2}.31`,
                                                    { m: ["hr", "block"] },
                                                    (node: Element) => {
                                                      w(
                                                        x2,
                                                        node,
                                                        x2.c.getBlockProps?.(it(x2, "block")),
                                                        ["wui-paged-text__block"],
                                                      );
                                                    },
                                                  );
                                                  hide(x2, [
                                                    ["figure", "block"],
                                                    ["img", "picture"],
                                                    ["p", "block"],
                                                  ]);
                                                } else {
                                                  if (
                                                    ((it(x2, "block") as unknown as Dyn)
                                                      ?.kind as unknown) === "picture"
                                                  ) {
                                                    el(
                                                      x2,
                                                      pl,
                                                      `${k}.${k2}.33`,
                                                      {
                                                        m: ["figure", "block"],
                                                        q: [["img", "picture"]],
                                                        sl: ["picture"],
                                                      },
                                                      (node: Element) => {
                                                        w(
                                                          x2,
                                                          node,
                                                          x2.c.getBlockProps?.(it(x2, "block")),
                                                          ["wui-paged-text__block"],
                                                        );
                                                      },
                                                      (pl: Place) => {
                                                        if (slotted(x2, "picture")) {
                                                          hide(x2, [["img", "picture"]]);
                                                        } else {
                                                          el(
                                                            x2,
                                                            pl,
                                                            `${k}.${k2}.36`,
                                                            { m: ["img", "picture"] },
                                                            (node: Element) => {
                                                              w(
                                                                x2,
                                                                node,
                                                                x2.c.getPictureProps?.(
                                                                  it(x2, "block"),
                                                                ),
                                                                ["wui-paged-text__picture"],
                                                              );
                                                            },
                                                          );
                                                        }
                                                        if (
                                                          (it(x2, "block") as unknown as Dyn)
                                                            ?.text !== undefined
                                                        ) {
                                                          el(
                                                            x2,
                                                            pl,
                                                            `${k}.${k2}.38`,
                                                            { m: ["figcaption"] },
                                                            (node: Element) => {
                                                              w(x2, node, undefined, [
                                                                "wui-paged-text__caption",
                                                              ]);
                                                            },
                                                            (pl: Place) => {
                                                              text(
                                                                x2,
                                                                pl,
                                                                `${k}.${k2}.39`,
                                                                (it(x2, "block") as unknown as Dyn)
                                                                  ?.text,
                                                              );
                                                            },
                                                          );
                                                        } else {
                                                        }
                                                      },
                                                    );
                                                    hide(x2, [["p", "block"]]);
                                                  } else {
                                                    el(
                                                      x2,
                                                      pl,
                                                      `${k}.${k2}.40`,
                                                      { m: ["p", "block"], g: 1 },
                                                      (node: Element) => {
                                                        w(
                                                          x2,
                                                          node,
                                                          x2.c.getBlockProps?.(it(x2, "block")),
                                                          ["wui-paged-text__block"],
                                                        );
                                                      },
                                                      (pl: Place) => {
                                                        if (slotted(x2, "default")) {
                                                          fill(x2, pl, { block: it(x2, "block") });
                                                        } else {
                                                          text(
                                                            x2,
                                                            pl,
                                                            `${k}.${k2}.43`,
                                                            (it(x2, "block") as unknown as Dyn)
                                                              ?.text,
                                                          );
                                                        }
                                                      },
                                                    );
                                                    hide(x2, [
                                                      ["figure", "block"],
                                                      ["img", "picture"],
                                                    ]);
                                                  }
                                                  hide(x2, [["hr", "block"]]);
                                                }
                                                hide(x2, [["blockquote", "block"]]);
                                              }
                                              hide(x2, [["h2", "block"]]);
                                            }
                                            hide(x2, [["h3", "block"]]);
                                          }
                                        },
                                      ];
                                    }),
                                  );
                                each2(
                                  x1,
                                  pl,
                                  `${k}.${k1}.14`,
                                  (it(x1, "chapter") as unknown as Dyn)?.blocks,
                                );
                                hide(x1, [["button", "retry"]]);
                              } else {
                                if ((it(x1, "chapter") as unknown as Dyn)?.failed) {
                                  el(
                                    x1,
                                    pl,
                                    `${k}.${k1}.45`,
                                    { m: ["button", "retry"] },
                                    (node: Element) => {
                                      w(x1, node, x1.c.getRetryProps?.(it(x1, "chapter")), [
                                        "wui-paged-text__retry",
                                      ]);
                                    },
                                    (pl: Place) => {
                                      text(x1, pl, `${k}.${k1}.46`, pagedTextStrings.retry);
                                    },
                                  );
                                } else {
                                  el(
                                    x1,
                                    pl,
                                    `${k}.${k1}.47`,
                                    { m: ["p"] },
                                    (node: Element) => {
                                      w(x1, node, undefined, ["wui-paged-text__loading"], {
                                        a: { role: "status" },
                                      });
                                    },
                                    (pl: Place) => {
                                      text(x1, pl, `${k}.${k1}.48`, x1.c.getLoadingText?.());
                                    },
                                  );
                                  hide(x1, [["button", "retry"]]);
                                }
                                hide(x1, [
                                  ["h3", "block"],
                                  ["h2", "block"],
                                  ["blockquote", "block"],
                                  ["hr", "block"],
                                  ["figure", "block"],
                                  ["img", "picture"],
                                  ["p", "block"],
                                ]);
                              }
                            },
                          );
                        },
                      );
                    }
                  };
                  each1(x, pl, "6", x.c.getChapters?.());
                },
              );
            },
          );
          if (slotted(x, "selection")) {
            const each3 = (x: X, pl: Place, k: string, of: unknown): void => {
              for (const v of list(of)) {
                const x3 = x.at(new Map<string, unknown>([...(x.i ?? []), ["selected", v]]));
                const k3 = JSON.stringify("selection");
                el(
                  x3,
                  pl,
                  `${k}.${k3}.51`,
                  { m: ["div", "selection"], sl: ["selection"] },
                  (node: Element) => {
                    w(x3, node, x3.c.getSelectionProps?.(it(x3, "selected")), [
                      "wui-paged-text__selection",
                    ]);
                  },
                );
              }
            };
            each3(x, pl, "50", x.c.getSelection?.());
          } else {
            hide(x, [["div", "selection"]]);
          }
        },
      );
    },
    p: {
      chapters: [88],
      defaultPlace: [16],
      onPlaceChange: [16],
      onProgress: [16],
      onNeed: [16],
      onPastEnd: [16],
      layout: [2, "page"],
      fontSize: [4],
      lineHeight: [4, 1.75],
      fontFamily: [2],
      measure: [4, 38],
      margin: [4],
      indent: [2, "auto"],
      tapZones: [2, "sides"],
      line: [4, 0],
      onPress: [16],
      onMiddle: [16],
      marks: [24],
      onMarkPress: [16],
      hits: [24],
      hit: [4],
      pace: [4],
      speed: [4],
      paused: [1, false],
      spoken: [16],
      label: [2],
      content: [16],
    },
    rf: [["element", 0]],
    b: [
      [
        effects,
        [
          { w: () => true, run: (x: X) => x.c.observe?.(x.n.o) },
          { f: (x: X) => x.c.getRevision?.(), run: (x: X) => x.c.rendered?.() },
          { f: (x: X) => x.c.getPacing?.(), run: (x: X) => x.c.setPacing?.() },
          { f: (x: X) => x.c.getPainted?.(), run: (x: X) => x.c.paint?.() },
        ],
      ],
    ],
    sl: {
      default: [
        ["h3", "block"],
        ["div", "content"],
        ["section", "chapter"],
        ["div", "track"],
        ["div", "stage"],
        ["div", "root", 1],
      ],
      picture: [
        ["figure", "block"],
        ["div", "content"],
        ["section", "chapter"],
        ["div", "track"],
        ["div", "stage"],
        ["div", "root", 1],
      ],
      selection: [
        ["div", "selection"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["div", "stage"],
      ["div", "track"],
      ["section", "chapter"],
      ["div", "layer"],
      ["div", "content"],
      ["h3", "block"],
      ["h2", "block"],
      ["blockquote", "block"],
      ["hr", "block"],
      ["figure", "block"],
      ["img", "picture"],
      ["p", "block"],
      ["button", "retry"],
      ["div", "selection"],
    ],
  },
  k: [
    "block",
    "chapter",
    "content",
    "layer",
    "picture",
    "probe",
    "retry",
    "root",
    "selection",
    "stage",
    "track",
  ],
  ctl: (x: X) =>
    createPagedTextController({
      chapters: () => x.p("chapters"),
      defaultPlace: x.p("defaultPlace"),
      get onPlaceChange() {
        const given = x.p("onPlaceChange") as ((...args: unknown[]) => unknown) | undefined;
        return (place: unknown, reason: unknown) => {
          x.emit("place-change", { place, ...(reason as object) });
          return given?.(place, reason);
        };
      },
      get onProgress() {
        const given = x.p("onProgress") as ((...args: unknown[]) => unknown) | undefined;
        return (progress: unknown) => {
          x.emit("reading-progress", { progress });
          return given?.(progress);
        };
      },
      get onNeed() {
        const given = x.p("onNeed") as ((...args: unknown[]) => unknown) | undefined;
        return (chapter: unknown) => {
          x.emit("need-chapter", { chapter });
          return given?.(chapter);
        };
      },
      get onPastEnd() {
        const given = x.p("onPastEnd") as ((...args: unknown[]) => unknown) | undefined;
        return (way: unknown) => {
          x.emit("past-end", { way });
          return given?.(way);
        };
      },
      layout: () => x.p("layout"),
      fontSize: () => x.p("fontSize"),
      lineHeight: () => x.p("lineHeight"),
      fontFamily: () => x.p("fontFamily"),
      measure: () => x.p("measure"),
      margin: () => x.p("margin"),
      indent: () => x.p("indent"),
      tapZones: () => x.p("tapZones"),
      line: () => x.p("line"),
      get onPress() {
        return x.p("onPress");
      },
      get onMiddle() {
        const given = x.p("onMiddle") as ((...args: unknown[]) => unknown) | undefined;
        return (press: unknown) => {
          x.emit("middle-press", { press });
          return given?.(press);
        };
      },
      marks: () => x.p("marks"),
      get onMarkPress() {
        const given = x.p("onMarkPress") as ((...args: unknown[]) => unknown) | undefined;
        if (given === undefined && !ls(x, "mark-press")) return undefined;
        return (id: unknown) => {
          x.emit("mark-press", { id });
          return given?.(id);
        };
      },
      hits: () => x.p("hits"),
      hit: () => x.p("hit"),
      pace: () => x.p("pace"),
      speed: () => x.p("speed"),
      paused: () => x.p("paused"),
      spoken: () => x.p("spoken"),
      label: () => x.p("label"),
      locale: () => locale(x.s.h),
      strings: () => pagedTextStrings,
    } as never),
  cb: binding,
  h: hear,
};

/**
 * `<wui-paged-text>`: PagedText, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiPagedTextElement extends WuiElement<WuiPagedTextEventMap> {
  static override readonly family: Family = family;

  /** All chapters, in their order. */
  declare chapters: readonly TextChapter[];

  /** Called with the place as the reader comes to rest at another. */
  declare onPlaceChange: ((place: TextPlace, reason: TextPlaceReason) => void) | undefined;

  /** Called along with it: how far that is. */
  declare onProgress: ((progress: TextProgress) => void) | undefined;

  /** Called for a chapter that is near and has no `blocks` yet, once until it has. */
  declare onNeed: ((chapter: string) => void) | undefined;

  /** A turn past the last page (1), or before the first (-1). */
  declare onPastEnd: ((way: 1 | -1) => void) | undefined;

  declare layout: PagedTextLayout;

  /** The size of its letters, in pixels. */
  declare fontSize: number | undefined;

  declare lineHeight: number;

  declare fontFamily: string | undefined;

  /** The most a line is long, in the width of a letter as wide as it is tall. */
  declare measure: number;

  /** The least room beside a page, in pixels. */
  declare margin: number | undefined;

  /** Whether a paragraph begins two letters in. `auto`: where it is Chinese. */
  declare indent: "auto" | "in" | "none";

  /** What a press at a side does: turn that way, or forward at both. */
  declare tapZones: "sides" | "forward" | "off";

  /** In a scroll: how far down the view the line is that is read, 0 to 1. */
  declare line: number;

  /** A press on the words, with their place. Answering `true` takes it over: nothing is turned. */
  declare onPress: ((place: Required<TextPlace>, press: TextPress) => boolean) | undefined;

  /** A press in the middle, or anywhere in a scroll. */
  declare onMiddle: ((press: TextPress) => void) | undefined;

  declare marks: readonly TextMark[] | undefined;

  /** A press on what is marked, with the mark's ID. */
  declare onMarkPress: ((id: string) => void) | undefined;

  /** What a search found, and which of it the reader is at. */
  declare hits: readonly TextSpan[] | undefined;

  declare hit: number | undefined;

  /**
   * Has the text go on by itself, at so many signs a minute: a scroll moves evenly, pages turn.
   * It waits while the reader touches it, selects words or has a menu open, and stops at the end.
   */
  declare pace: number | undefined;

  /** The same in pixels a second, whatever the letters. */
  declare speed: number | undefined;

  /** Has it wait for as long: while the reader's own settings are open. */
  declare paused: boolean;

  /** What is read aloud now: the pages follow it, but for a while after the reader turned. */
  declare spoken: TextSpan | undefined;

  declare label: string | undefined;

  /**
   * What an entry holds: a function of what the entry is, asked once for each and again only when
   * another function is set. It gives a node, several in a fragment, or text.
   */
  declare content:
    | ((scope: {
        block: NonNullable<
          NonNullable<
            NonNullable<readonly TextChapter[]> extends readonly (infer Each)[] ? Each : unknown
          > extends infer Each
            ? Each extends unknown
              ? "blocks" extends keyof Each
                ? Each["blocks"]
                : undefined
              : never
            : never
        > extends readonly (infer Each)[]
          ? Each
          : unknown;
      }) => Node | string | null | undefined)
    | undefined;

  /** Core's method of this name; it does nothing until the element is on the page. */
  turn(...given: Parameters<PagedTextController["turn"]>): void {
    (stateOf(this)?.c as PagedTextController | undefined)?.turn(...given);
  }

  /** Core's method of this name; it does nothing until the element is on the page. */
  goTo(...given: Parameters<PagedTextController["goTo"]>): void {
    (stateOf(this)?.c as PagedTextController | undefined)?.goTo(...given);
  }

  /** Core's method of this name; it does nothing until the element is on the page. */
  goToShare(...given: Parameters<PagedTextController["goToShare"]>): void {
    (stateOf(this)?.c as PagedTextController | undefined)?.goToShare(...given);
  }

  /** Core's method of this name; it does nothing until the element is on the page. */
  getPlace(...given: Parameters<PagedTextController["getPlace"]>): void {
    (stateOf(this)?.c as PagedTextController | undefined)?.getPlace(...given);
  }

  /** Core's method of this name; it does nothing until the element is on the page. */
  getProgress(...given: Parameters<PagedTextController["getProgress"]>): void {
    (stateOf(this)?.c as PagedTextController | undefined)?.getProgress(...given);
  }

  /** Core's method of this name; it does nothing until the element is on the page. */
  clearSelection(...given: Parameters<PagedTextController["clearSelection"]>): void {
    (stateOf(this)?.c as PagedTextController | undefined)?.clearSelection(...given);
  }
}

/** Registers `<wui-paged-text>`; safe to call more than once. */
export function definePagedText(): void {
  define("wui-paged-text", WuiPagedTextElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-paged-text": WuiPagedTextElement;
  }
}
