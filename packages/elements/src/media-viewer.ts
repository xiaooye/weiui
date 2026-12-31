// Generated from packages/core/src/blueprint/components/media-viewer.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated c0ef34679dbd0da9
import {
  type MediaViewerController,
  type MediaViewerItem,
  type MediaViewerLayout,
  mediaViewerStrings,
  type ViewerPage,
} from "@weiui/core";
import { createMediaViewerController } from "@weiui/core/controllers";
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
import { math } from "./runtime/expr.js";
import { entries, fill } from "./runtime/filled.js";
import { chevronLeftIcon, closeIcon } from "./runtime/glyphs.js";
import { it } from "./runtime/item.js";
import { hear, ls } from "./runtime/listens.js";
import { binding, ch, ov } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { advance, el, hide, list, lit, make, slotted, text } from "./runtime/render.js";

/** The events `<wui-media-viewer>` and its parts dispatch. */
export interface WuiMediaViewerEventMap extends Omit<HTMLElementEventMap, "close"> {
  /** The at a user asked for. Cancelable: preventing it keeps the at as it was. */
  "at-change": CustomEvent<number>;
  /** The playing a user asked for. Cancelable: preventing it keeps the playing as it was. */
  "playing-change": CustomEvent<boolean>;
  /**
   * `onPastEnd` as an event, for a page that sets no property: dispatched on its element each
   * time MediaViewer hands a way over, before the `onPastEnd` set (if any) is called, with the
   * way as the detail; it bubbles.
   */
  "past-end": CustomEvent<{ way: 1 | -1 }>;
  /**
   * MediaViewer's `close`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  close: CustomEvent<unknown>;
}

/** MediaViewer's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "media-viewer",
  root: {
    n: "MediaViewer",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-media-viewer", "dark"]);
        },
        (pl: Place) => {
          el(x, pl, "2", { m: ["div", "backdrop"] }, (node: Element) => {
            w(x, node, x.c.getBackdropProps?.(), ["wui-media-viewer__backdrop"]);
          });
          el(
            x,
            pl,
            "3",
            { m: ["div", "stage"], g: 1 },
            (node: Element) => {
              w(x, node, x.c.getStageProps?.(), ["wui-media-viewer__stage"]);
            },
            (pl: Place) => {
              if (x.c.isStrip?.()) {
                el(x, pl, "5", { m: ["div", "space"] }, (node: Element) => {
                  w(x, node, x.c.getSpaceProps?.("before"), ["wui-media-viewer__space"]);
                });
                const each1 = (x: X, pl: Place, k: string, of: unknown): void =>
                  entries(
                    x,
                    pl,
                    k,
                    list(of).map((v) => {
                      const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["page", v]]));
                      const k1 = JSON.stringify((it(x1, "page") as unknown as Dyn)?.key);
                      return [
                        k1,
                        () => {
                          el(
                            x1,
                            pl,
                            `${k}.${k1}.7`,
                            { m: ["div", "frame"], g: 1 },
                            (node: Element) => {
                              w(x1, node, x1.c.getFrameProps?.(it(x1, "page")), [
                                "wui-media-viewer__frame",
                              ]);
                            },
                            (pl: Place) => {
                              if ((it(x1, "page") as unknown as Dyn)?.near) {
                                if (slotted(x1, "default")) {
                                  fill(x1, pl, {
                                    item: (it(x1, "page") as unknown as Dyn)?.item,
                                    index: (it(x1, "page") as unknown as Dyn)?.index,
                                  });
                                  hide(x1, [
                                    ["button", "retry"],
                                    ["img", "picture"],
                                  ]);
                                } else {
                                  if (x1.c.isFailed?.(it(x1, "page"))) {
                                    el(
                                      x1,
                                      pl,
                                      `${k}.${k1}.12`,
                                      { m: ["button", "retry"] },
                                      (node: Element) => {
                                        w(x1, node, x1.c.getRetryProps?.(it(x1, "page")), [
                                          "wui-media-viewer__retry",
                                        ]);
                                      },
                                      (pl: Place) => {
                                        lit(x1, pl, `${k}.${k1}.13`, "↻");
                                      },
                                    );
                                    hide(x1, [["img", "picture"]]);
                                  } else {
                                    el(
                                      x1,
                                      pl,
                                      `${k}.${k1}.14`,
                                      { m: ["img", "picture"] },
                                      (node: Element) => {
                                        w(x1, node, x1.c.getPictureProps?.(it(x1, "page")), [
                                          "wui-media-viewer__picture",
                                        ]);
                                      },
                                    );
                                    hide(x1, [["button", "retry"]]);
                                  }
                                }
                                if (slotted(x1, "overlay")) {
                                  el(
                                    x1,
                                    pl,
                                    `${k}.${k1}.16`,
                                    { m: ["div"], sl: ["overlay"] },
                                    (node: Element) => {
                                      w(x1, node, undefined, ["wui-media-viewer__overlay"]);
                                    },
                                  );
                                } else {
                                }
                              } else {
                                hide(x1, [
                                  ["button", "retry"],
                                  ["img", "picture"],
                                ]);
                              }
                            },
                          );
                        },
                      ];
                    }),
                  );
                each1(x, pl, "6", x.c.getPages?.());
                el(x, pl, "18", { m: ["div", "space"] }, (node: Element) => {
                  w(x, node, x.c.getSpaceProps?.("after"), ["wui-media-viewer__space"]);
                });
                hide(x, [
                  ["div", "track"],
                  ["div", "slide"],
                  ["div", "zoom"],
                  ["div", "frame"],
                  ["button", "retry"],
                  ["img", "picture"],
                ]);
              } else {
                el(
                  x,
                  pl,
                  "19",
                  { m: ["div", "track"], g: 1 },
                  (node: Element) => {
                    w(x, node, x.c.getTrackProps?.(), ["wui-media-viewer__track"]);
                  },
                  (pl: Place) => {
                    const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                      for (const v of list(of)) {
                        const x2 = x.at(new Map<string, unknown>([...(x.i ?? []), ["sheet", v]]));
                        const k2 = JSON.stringify((it(x2, "sheet") as unknown as Dyn)?.key);
                        el(
                          x2,
                          pl,
                          `${k}.${k2}.21`,
                          { m: ["div", "slide"], g: 1 },
                          (node: Element) => {
                            w(x2, node, x2.c.getSlideProps?.(it(x2, "sheet")), [
                              "wui-media-viewer__slide",
                            ]);
                          },
                          (pl: Place) => {
                            el(
                              x2,
                              pl,
                              `${k}.${k2}.22`,
                              { m: ["div", "zoom"], g: 1 },
                              (node: Element) => {
                                w(x2, node, x2.c.getZoomProps?.(it(x2, "sheet")), [
                                  "wui-media-viewer__zoom",
                                ]);
                              },
                              (pl: Place) => {
                                const each3 = (x: X, pl: Place, k: string, of: unknown): void =>
                                  entries(
                                    x,
                                    pl,
                                    k,
                                    list(of).map((v) => {
                                      const x3 = x.at(
                                        new Map<string, unknown>([...(x.i ?? []), ["page", v]]),
                                      );
                                      const k3 = JSON.stringify(
                                        (it(x3, "page") as unknown as Dyn)?.key,
                                      );
                                      return [
                                        k3,
                                        () => {
                                          el(
                                            x3,
                                            pl,
                                            `${k}.${k3}.24`,
                                            { m: ["div", "frame"], g: 1 },
                                            (node: Element) => {
                                              w(x3, node, x3.c.getFrameProps?.(it(x3, "page")), [
                                                "wui-media-viewer__frame",
                                              ]);
                                            },
                                            (pl: Place) => {
                                              if ((it(x3, "page") as unknown as Dyn)?.near) {
                                                if (slotted(x3, "default")) {
                                                  fill(x3, pl, {
                                                    item: (it(x3, "page") as unknown as Dyn)?.item,
                                                    index: (it(x3, "page") as unknown as Dyn)
                                                      ?.index,
                                                  });
                                                  hide(x3, [
                                                    ["button", "retry"],
                                                    ["img", "picture"],
                                                  ]);
                                                } else {
                                                  if (x3.c.isFailed?.(it(x3, "page"))) {
                                                    el(
                                                      x3,
                                                      pl,
                                                      `${k}.${k3}.29`,
                                                      { m: ["button", "retry"] },
                                                      (node: Element) => {
                                                        w(
                                                          x3,
                                                          node,
                                                          x3.c.getRetryProps?.(it(x3, "page")),
                                                          ["wui-media-viewer__retry"],
                                                        );
                                                      },
                                                      (pl: Place) => {
                                                        lit(x3, pl, `${k}.${k3}.30`, "↻");
                                                      },
                                                    );
                                                    hide(x3, [["img", "picture"]]);
                                                  } else {
                                                    el(
                                                      x3,
                                                      pl,
                                                      `${k}.${k3}.31`,
                                                      { m: ["img", "picture"] },
                                                      (node: Element) => {
                                                        w(
                                                          x3,
                                                          node,
                                                          x3.c.getPictureProps?.(it(x3, "page")),
                                                          ["wui-media-viewer__picture"],
                                                        );
                                                      },
                                                    );
                                                    hide(x3, [["button", "retry"]]);
                                                  }
                                                }
                                                if (slotted(x3, "overlay")) {
                                                  el(
                                                    x3,
                                                    pl,
                                                    `${k}.${k3}.33`,
                                                    { m: ["div"], sl: ["overlay"] },
                                                    (node: Element) => {
                                                      w(x3, node, undefined, [
                                                        "wui-media-viewer__overlay",
                                                      ]);
                                                    },
                                                  );
                                                } else {
                                                }
                                              } else {
                                                hide(x3, [
                                                  ["button", "retry"],
                                                  ["img", "picture"],
                                                ]);
                                              }
                                            },
                                          );
                                        },
                                      ];
                                    }),
                                  );
                                each3(
                                  x2,
                                  pl,
                                  `${k}.${k2}.23`,
                                  (it(x2, "sheet") as unknown as Dyn)?.pages,
                                );
                              },
                            );
                          },
                        );
                      }
                    };
                    each2(x, pl, "20", x.c.getSheets?.());
                  },
                );
                hide(x, [
                  ["div", "space"],
                  ["div", "frame"],
                  ["button", "retry"],
                  ["img", "picture"],
                  ["div", "space"],
                ]);
              }
            },
          );
          el(
            x,
            pl,
            "35",
            {
              m: ["div"],
              q: [
                ["button", "play"],
                ["button", "close"],
              ],
              sl: ["actions"],
            },
            (node: Element) => {
              w(x, node, undefined, ["wui-media-viewer__bar", "wui-media-viewer__bar--top"]);
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "36",
                { m: ["span"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-media-viewer__count"], {
                    a: { "aria-live": "polite" },
                  });
                },
                (pl: Place) => {
                  text(x, pl, "37", x.c.getCountText?.());
                },
              );
              if (slotted(x, "actions")) {
                const each4 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const [i4, v] of list(of).entries()) {
                    const x4 = x.at(new Map<string, unknown>([...(x.i ?? []), ["current", v]]));
                    el(
                      x4,
                      pl,
                      `${k}.${i4}.40`,
                      { m: ["div"], sl: ["actions"] },
                      (node: Element) => {
                        w(x4, node, undefined, ["wui-media-viewer__actions"]);
                      },
                    );
                  }
                };
                each4(x, pl, "39", x.c.getCurrent?.());
              } else {
              }
              if (x.p("slideshow")) {
                el(
                  x,
                  pl,
                  "43",
                  { m: ["button", "play"] },
                  (node: Element) => {
                    w(x, node, x.c.getPlayProps?.(), ["wui-media-viewer__button"]);
                  },
                  (pl: Place) => {
                    if (x.c.isPlaying?.()) {
                      lit(x, pl, "45", "❚❚");
                    } else {
                      lit(x, pl, "46", "▶");
                    }
                  },
                );
              } else {
                hide(x, [["button", "play"]]);
              }
              if (ls(x, "close")) {
                el(
                  x,
                  pl,
                  "48",
                  { m: ["button", "close"] },
                  (node: Element) => {
                    w(x, node, x.c.getCloseProps?.(), ["wui-media-viewer__button"]);
                  },
                  (pl: Place) => {
                    advance(
                      pl,
                      make(x, pl, "49", () => closeIcon(x.s.h.ownerDocument)),
                    );
                  },
                );
              } else {
                hide(x, [["button", "close"]]);
              }
            },
          );
          if (!x.c.isStrip?.()) {
            el(
              x,
              pl,
              "51",
              { m: ["button", "previous"] },
              (node: Element) => {
                w(x, node, x.c.getPreviousProps?.(), [
                  "wui-media-viewer__button",
                  "wui-media-viewer__turn",
                ]);
              },
              (pl: Place) => {
                advance(
                  pl,
                  make(x, pl, "52", () => chevronLeftIcon(x.s.h.ownerDocument)),
                );
              },
            );
            el(
              x,
              pl,
              "53",
              { m: ["button", "next"] },
              (node: Element) => {
                w(x, node, x.c.getNextProps?.(), [
                  "wui-media-viewer__button",
                  "wui-media-viewer__turn",
                  "wui-media-viewer__turn--next",
                ]);
              },
              (pl: Place) => {
                advance(
                  pl,
                  make(x, pl, "54", () => chevronLeftIcon(x.s.h.ownerDocument)),
                );
              },
            );
          } else {
            hide(x, [
              ["button", "previous"],
              ["button", "next"],
            ]);
          }
          el(
            x,
            pl,
            "55",
            {
              m: ["div"],
              q: [
                ["button", "thumb"],
                ["input", "scrub"],
              ],
              sl: ["caption"],
            },
            (node: Element) => {
              w(x, node, undefined, ["wui-media-viewer__bar", "wui-media-viewer__bar--bottom"]);
            },
            (pl: Place) => {
              const each5 = (x: X, pl: Place, k: string, of: unknown): void => {
                for (const [i5, v] of list(of).entries()) {
                  const x5 = x.at(new Map<string, unknown>([...(x.i ?? []), ["current", v]]));
                  if (
                    slotted(x5, "caption") ||
                    ((it(x5, "current") as unknown as Dyn)?.item as unknown as Dyn)?.caption !==
                      undefined
                  ) {
                    el(
                      x5,
                      pl,
                      `${k}.${i5}.58`,
                      { m: ["div"], sl: ["caption"] },
                      (node: Element) => {
                        w(x5, node, undefined, ["wui-media-viewer__caption"]);
                      },
                      (pl: Place) => {
                        if (slotted(x5, "caption")) {
                        } else {
                          text(
                            x5,
                            pl,
                            `${k}.${i5}.61`,
                            ((it(x5, "current") as unknown as Dyn)?.item as unknown as Dyn)
                              ?.caption,
                          );
                        }
                      },
                    );
                  } else {
                  }
                }
              };
              each5(x, pl, "56", x.c.getCurrent?.());
              if (x.p("rail")) {
                el(
                  x,
                  pl,
                  "63",
                  { m: ["div"], q: [["button", "thumb"]] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-media-viewer__rail"]);
                  },
                  (pl: Place) => {
                    const each6 = (x: X, pl: Place, k: string, of: unknown): void => {
                      for (const v of list(of)) {
                        const x6 = x.at(new Map<string, unknown>([...(x.i ?? []), ["thumb", v]]));
                        const k6 = JSON.stringify((it(x6, "thumb") as unknown as Dyn)?.key);
                        el(
                          x6,
                          pl,
                          `${k}.${k6}.65`,
                          { m: ["button", "thumb"] },
                          (node: Element) => {
                            w(x6, node, x6.c.getThumbProps?.(it(x6, "thumb")), [
                              "wui-media-viewer__thumb",
                            ]);
                          },
                          (pl: Place) => {
                            if (
                              ((it(x6, "thumb") as unknown as Dyn)?.item as unknown as Dyn)
                                ?.thumbnail !== undefined
                            ) {
                              el(x6, pl, `${k}.${k6}.67`, { m: ["img"] }, (node: Element) => {
                                w(x6, node, undefined, [], {
                                  a: {
                                    src: (
                                      (it(x6, "thumb") as unknown as Dyn)?.item as unknown as Dyn
                                    )?.thumbnail,
                                    alt: "",
                                    decoding: "async",
                                  },
                                });
                              });
                            } else {
                              text(
                                x6,
                                pl,
                                `${k}.${k6}.68`,
                                math("+", (it(x6, "thumb") as unknown as Dyn)?.index, 1),
                              );
                            }
                          },
                        );
                      }
                    };
                    each6(x, pl, "64", x.c.getThumbs?.());
                  },
                );
              } else {
                hide(x, [["button", "thumb"]]);
              }
              if (x.p("scrubber")) {
                el(x, pl, "70", { m: ["input", "scrub"] }, (node: Element) => {
                  w(x, node, x.c.getScrubProps?.(), ["wui-media-viewer__scrub"]);
                });
              } else {
                hide(x, [["input", "scrub"]]);
              }
            },
          );
        },
      );
    },
    p: {
      items: [88],
      defaultAt: [4, 0, undefined, "at"],
      layout: [2, "single"],
      rtl: [1, false],
      coverAlone: [1, false],
      preload: [4, 1],
      defaultPlaying: [1, false, undefined, "playing"],
      interval: [4, 5000],
      tapSides: [1, false],
      onTap: [16],
      onPastEnd: [16],
      origin: [16],
      label: [2],
      rail: [1, false],
      scrubber: [1, false],
      slideshow: [1, false],
      content: [16],
    },
    rf: [["element", 0]],
    b: [
      [
        effects,
        [
          { w: () => true, run: (x: X) => x.c.observe?.(x.n.o) },
          { f: (x: X) => x.c.getRevision?.(), run: (x: X) => x.c.rendered?.() },
        ],
      ],
    ],
    sl: {
      default: [
        ["div", "frame"],
        ["div", "stage"],
        ["div", "root", 1],
      ],
      overlay: [
        ["div", "frame"],
        ["div", "stage"],
        ["div", "root", 1],
      ],
      actions: [["div", "root", 1]],
      caption: [["div", "root", 1]],
    },
    pe: [
      ["div", "backdrop"],
      ["div", "stage"],
      ["div", "space"],
      ["div", "frame"],
      ["button", "retry"],
      ["img", "picture"],
      ["div", "space"],
      ["div", "track"],
      ["div", "slide"],
      ["div", "zoom"],
      ["div", "frame"],
      ["button", "retry"],
      ["img", "picture"],
      ["button", "play"],
      ["button", "close"],
      ["button", "previous"],
      ["button", "next"],
      ["button", "thumb"],
      ["input", "scrub"],
    ],
  },
  k: [
    "backdrop",
    "close",
    "frame",
    "next",
    "picture",
    "play",
    "previous",
    "retry",
    "root",
    "scrub",
    "slide",
    "space",
    "stage",
    "thumb",
    "track",
    "zoom",
  ],
  models: {
    at: [4, "at-change", (x: X) => x.c.getAt?.(), "defaultAt"],
    playing: [1, "playing-change", (x: X) => x.c.isPlaying?.(), "defaultPlaying"],
  },
  ctl: (x: X) =>
    createMediaViewerController({
      items: () => x.p("items"),
      at: () => ov(x.s, "at"),
      defaultAt: x.p("defaultAt"),
      onAtChange: (v: unknown) => ch(x.s, undefined, "at", v),
      layout: () => x.p("layout"),
      rtl: () => x.p("rtl"),
      coverAlone: () => x.p("coverAlone"),
      preload: () => x.p("preload"),
      playing: () => ov(x.s, "playing"),
      defaultPlaying: x.p("defaultPlaying"),
      onPlayingChange: (v: unknown) => ch(x.s, undefined, "playing", v),
      interval: () => x.p("interval"),
      tapSides: () => x.p("tapSides"),
      get onTap() {
        return x.p("onTap");
      },
      get onClose() {
        return ls(x, "close") ? (d?: unknown) => x.emit("close", d) : undefined;
      },
      get onPastEnd() {
        const given = x.p("onPastEnd") as ((...args: unknown[]) => unknown) | undefined;
        return (way: unknown) => {
          x.emit("past-end", { way });
          return given?.(way);
        };
      },
      get origin() {
        return x.p("origin");
      },
      label: () => x.p("label"),
      locale: () => locale(x.s.h),
      strings: () => mediaViewerStrings,
    } as never),
  cb: binding,
  h: hear,
};

/**
 * `<wui-media-viewer>`: MediaViewer, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiMediaViewerElement extends WuiElement<WuiMediaViewerEventMap> {
  static override readonly family: Family = family;

  declare items: readonly MediaViewerItem[];

  declare layout: MediaViewerLayout;

  /** Whether it is read from right to left: the next picture is at the left. */
  declare rtl: boolean;

  /** In a spread, whether the first picture stands alone, as a cover does. */
  declare coverAlone: boolean;

  /** How many pictures or spreads on either side are loaded ahead; 0 for none. */
  declare preload: number;

  /** How long a picture shows then, in milliseconds. */
  declare interval: number;

  /** Whether a press near a side turns, and only one in the middle shows or hides the bars. */
  declare tapSides: boolean;

  /**
   * A single press on the pictures, at a share of the width and the height. Answering `true`
   * takes it over.
   */
  declare onTap: ((x: number, y: number) => boolean) | undefined;

  /** A turn past the last picture (1), or before the first (-1): another chapter. */
  declare onPastEnd: ((way: 1 | -1) => void) | undefined;

  /** The element a picture was opened from, which it comes out of and goes back into. */
  declare origin: ((item: MediaViewerItem, index: number) => unknown) | undefined;

  /** What it is, for a screen reader. */
  declare label: string | undefined;

  /** Shows a rail of small pictures, those near the one that is looked at. */
  declare rail: boolean;

  /** Shows a line to go along all pictures on, for more than a few. */
  declare scrubber: boolean;

  /** Shows the button that has it go on by itself. */
  declare slideshow: boolean;

  /**
   * What an entry holds: a function of what the entry is, asked once for each and again only when
   * another function is set. It gives a node, several in a fragment, or text.
   */
  declare content:
    | ((scope: {
        item: NonNullable<
          NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "item" extends keyof Each
              ? Each["item"]
              : undefined
            : never
          : never;
        index: NonNullable<
          NonNullable<readonly ViewerPage[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "index" extends keyof Each
              ? Each["index"]
              : undefined
            : never
          : never;
      }) => Node | string | null | undefined)
    | undefined;

  /**
   * The at now: setting it changes it without an event. Its attribute `at` is where it starts
   * (the picture shown at first, by its place).
   */
  declare at: number;

  /**
   * The playing now: setting it changes it without an event. Its attribute `playing` is where it
   * starts (whether it goes on by itself).
   */
  declare playing: boolean;

  /** Core's method of this name; it does nothing until the element is on the page. */
  goTo(...given: Parameters<MediaViewerController["goTo"]>): void {
    (stateOf(this)?.c as MediaViewerController | undefined)?.goTo(...given);
  }

  /** Core's method of this name; it does nothing until the element is on the page. */
  turn(...given: Parameters<MediaViewerController["turn"]>): void {
    (stateOf(this)?.c as MediaViewerController | undefined)?.turn(...given);
  }

  /** Core's method of this name; it does nothing until the element is on the page. */
  zoomTo(...given: Parameters<MediaViewerController["zoomTo"]>): void {
    (stateOf(this)?.c as MediaViewerController | undefined)?.zoomTo(...given);
  }

  /** Core's method of this name; it does nothing until the element is on the page. */
  close(...given: Parameters<MediaViewerController["close"]>): void {
    (stateOf(this)?.c as MediaViewerController | undefined)?.close(...given);
  }
}

/** Registers `<wui-media-viewer>`; safe to call more than once. */
export function defineMediaViewer(): void {
  define("wui-media-viewer", WuiMediaViewerElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-media-viewer": WuiMediaViewerElement;
  }
}
