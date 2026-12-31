// Generated from packages/core/src/blueprint/components/media-viewer.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 38dd488d54757712
import {
  type MediaViewerController,
  type MediaViewerItem,
  type MediaViewerLayout,
  type MediaViewerPanes,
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
  /** The scale a user asked for. Cancelable: preventing it keeps the scale as it was. */
  "scale-change": CustomEvent<number>;
  /** The overview a user asked for. Cancelable: preventing it keeps the overview as it was. */
  "overview-change": CustomEvent<boolean>;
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
                el(
                  x,
                  pl,
                  "5",
                  { m: ["div", "column"], g: 1 },
                  (node: Element) => {
                    w(x, node, x.c.getColumnProps?.(), ["wui-media-viewer__column"]);
                  },
                  (pl: Place) => {
                    el(x, pl, "6", { m: ["div", "space"] }, (node: Element) => {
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
                                `${k}.${k1}.8`,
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
                                          `${k}.${k1}.13`,
                                          { m: ["button", "retry"] },
                                          (node: Element) => {
                                            w(x1, node, x1.c.getRetryProps?.(it(x1, "page")), [
                                              "wui-media-viewer__retry",
                                            ]);
                                          },
                                          (pl: Place) => {
                                            lit(x1, pl, `${k}.${k1}.14`, "↻");
                                          },
                                        );
                                        hide(x1, [["img", "picture"]]);
                                      } else {
                                        el(
                                          x1,
                                          pl,
                                          `${k}.${k1}.15`,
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
                                        `${k}.${k1}.17`,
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
                    each1(x, pl, "7", x.c.getPages?.());
                    el(x, pl, "19", { m: ["div", "space"] }, (node: Element) => {
                      w(x, node, x.c.getSpaceProps?.("after"), ["wui-media-viewer__space"]);
                    });
                  },
                );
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
                  "20",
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
                          `${k}.${k2}.22`,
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
                              `${k}.${k2}.23`,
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
                                            `${k}.${k3}.25`,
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
                                                      `${k}.${k3}.30`,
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
                                                        lit(x3, pl, `${k}.${k3}.31`, "↻");
                                                      },
                                                    );
                                                    hide(x3, [["img", "picture"]]);
                                                  } else {
                                                    el(
                                                      x3,
                                                      pl,
                                                      `${k}.${k3}.32`,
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
                                                    `${k}.${k3}.34`,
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
                                  `${k}.${k2}.24`,
                                  (it(x2, "sheet") as unknown as Dyn)?.pages,
                                );
                              },
                            );
                          },
                        );
                      }
                    };
                    each2(x, pl, "21", x.c.getSheets?.());
                  },
                );
                hide(x, [
                  ["div", "column"],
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
            "36",
            {
              m: ["div"],
              q: [
                ["button", "pages"],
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
                "37",
                { m: ["span"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-media-viewer__count"], {
                    a: { "aria-live": "polite" },
                  });
                },
                (pl: Place) => {
                  text(x, pl, "38", x.c.getCountText?.());
                },
              );
              if (slotted(x, "actions")) {
                const each4 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const [i4, v] of list(of).entries()) {
                    const x4 = x.at(new Map<string, unknown>([...(x.i ?? []), ["current", v]]));
                    el(
                      x4,
                      pl,
                      `${k}.${i4}.41`,
                      { m: ["div"], sl: ["actions"] },
                      (node: Element) => {
                        w(x4, node, undefined, ["wui-media-viewer__actions"]);
                      },
                    );
                  }
                };
                each4(x, pl, "40", x.c.getCurrent?.());
              } else {
              }
              if (x.p("pages")) {
                el(
                  x,
                  pl,
                  "44",
                  { m: ["button", "pages"] },
                  (node: Element) => {
                    w(x, node, x.c.getPagesProps?.(), ["wui-media-viewer__button"]);
                  },
                  (pl: Place) => {
                    lit(x, pl, "45", "▦");
                  },
                );
              } else {
                hide(x, [["button", "pages"]]);
              }
              if (x.p("slideshow")) {
                el(
                  x,
                  pl,
                  "47",
                  { m: ["button", "play"] },
                  (node: Element) => {
                    w(x, node, x.c.getPlayProps?.(), ["wui-media-viewer__button"]);
                  },
                  (pl: Place) => {
                    if (x.c.isPlaying?.()) {
                      lit(x, pl, "49", "❚❚");
                    } else {
                      lit(x, pl, "50", "▶");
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
                  "52",
                  { m: ["button", "close"] },
                  (node: Element) => {
                    w(x, node, x.c.getCloseProps?.(), ["wui-media-viewer__button"]);
                  },
                  (pl: Place) => {
                    advance(
                      pl,
                      make(x, pl, "53", () => closeIcon(x.s.h.ownerDocument)),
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
              "55",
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
                  make(x, pl, "56", () => chevronLeftIcon(x.s.h.ownerDocument)),
                );
              },
            );
            el(
              x,
              pl,
              "57",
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
                  make(x, pl, "58", () => chevronLeftIcon(x.s.h.ownerDocument)),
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
            "59",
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
                      `${k}.${i5}.62`,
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
                            `${k}.${i5}.65`,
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
              each5(x, pl, "60", x.c.getCurrent?.());
              if (x.p("rail")) {
                el(
                  x,
                  pl,
                  "67",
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
                          `${k}.${k6}.69`,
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
                              el(x6, pl, `${k}.${k6}.71`, { m: ["img"] }, (node: Element) => {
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
                                `${k}.${k6}.72`,
                                math("+", (it(x6, "thumb") as unknown as Dyn)?.index, 1),
                              );
                            }
                          },
                        );
                      }
                    };
                    each6(x, pl, "68", x.c.getThumbs?.());
                  },
                );
              } else {
                hide(x, [["button", "thumb"]]);
              }
              if (x.p("scrubber")) {
                el(x, pl, "74", { m: ["input", "scrub"] }, (node: Element) => {
                  w(x, node, x.c.getScrubProps?.(), ["wui-media-viewer__scrub"]);
                });
              } else {
                hide(x, [["input", "scrub"]]);
              }
            },
          );
          if (x.c.isOverview?.()) {
            el(
              x,
              pl,
              "76",
              {
                m: ["div", "overview"],
                q: [
                  ["div", "cells"],
                  ["button", "cell"],
                ],
                sl: ["cell"],
                r: "overview",
              },
              (node: Element) => {
                w(x, node, x.c.getOverviewProps?.(), ["wui-media-viewer__overview"]);
              },
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "77",
                  { m: ["div", "cells"], q: [["button", "cell"]], sl: ["cell"] },
                  (node: Element) => {
                    w(x, node, x.c.getCellsProps?.(), ["wui-media-viewer__cells"]);
                  },
                  (pl: Place) => {
                    const each7 = (x: X, pl: Place, k: string, of: unknown): void => {
                      for (const v of list(of)) {
                        const x7 = x.at(new Map<string, unknown>([...(x.i ?? []), ["place", v]]));
                        const k7 = JSON.stringify((it(x7, "place") as unknown as Dyn)?.key);
                        el(
                          x7,
                          pl,
                          `${k}.${k7}.79`,
                          { m: ["button", "cell"], sl: ["cell"] },
                          (node: Element) => {
                            w(x7, node, x7.c.getCellProps?.(it(x7, "place")), [
                              "wui-media-viewer__cell",
                            ]);
                          },
                          (pl: Place) => {
                            if (slotted(x7, "cell")) {
                            } else {
                              if (
                                ((it(x7, "place") as unknown as Dyn)?.item as unknown as Dyn)
                                  ?.thumbnail !== undefined
                              ) {
                                el(x7, pl, `${k}.${k7}.83`, { m: ["img"] }, (node: Element) => {
                                  w(x7, node, undefined, [], {
                                    a: {
                                      src: (
                                        (it(x7, "place") as unknown as Dyn)?.item as unknown as Dyn
                                      )?.thumbnail,
                                      alt: "",
                                      decoding: "async",
                                    },
                                  });
                                });
                              } else {
                              }
                            }
                            el(
                              x7,
                              pl,
                              `${k}.${k7}.84`,
                              { m: ["span"] },
                              (node: Element) => {
                                w(x7, node, undefined, ["wui-media-viewer__number"]);
                              },
                              (pl: Place) => {
                                text(
                                  x7,
                                  pl,
                                  `${k}.${k7}.85`,
                                  x7.c.getCellNumber?.(it(x7, "place")),
                                );
                              },
                            );
                          },
                        );
                      }
                    };
                    each7(x, pl, "78", x.c.getCells?.());
                  },
                );
              },
            );
          } else {
            hide(x, [
              ["div", "overview"],
              ["div", "cells"],
              ["button", "cell"],
            ]);
          }
        },
      );
    },
    p: {
      items: [88],
      defaultAt: [4, 0, undefined, "at"],
      layout: [2, "single"],
      rtl: [1, false],
      coverAlone: [1, false],
      panes: [2],
      defaultScale: [4, 1, undefined, "scale"],
      stripStep: [4, 0.85],
      stripSpeed: [4],
      paused: [1, false],
      defaultOverview: [1, false, undefined, "overview"],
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
      pages: [1, false],
      slideshow: [1, false],
      content: [16],
    },
    rf: [
      ["element", 0],
      ["overview", ["div", "overview"]],
    ],
    b: [
      [
        effects,
        [
          { w: () => true, run: (x: X) => x.c.observe?.(x.n.o) },
          { f: (x: X) => x.c.getRevision?.(), run: (x: X) => x.c.rendered?.() },
          { f: (x: X) => x.c.getPacing?.(), run: (x: X) => x.c.setPacing?.() },
          {
            w: (x: X) => x.c.isOverview?.(),
            run: (x: X) => x.c.observeOverview?.(x.ref("overview")),
          },
        ],
      ],
    ],
    sl: {
      default: [
        ["div", "frame"],
        ["div", "column"],
        ["div", "stage"],
        ["div", "root", 1],
      ],
      overlay: [
        ["div", "frame"],
        ["div", "column"],
        ["div", "stage"],
        ["div", "root", 1],
      ],
      actions: [["div", "root", 1]],
      caption: [["div", "root", 1]],
      cell: [
        ["button", "cell"],
        ["div", "cells"],
        ["div", "overview"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["div", "backdrop"],
      ["div", "stage"],
      ["div", "column"],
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
      ["button", "pages"],
      ["button", "play"],
      ["button", "close"],
      ["button", "previous"],
      ["button", "next"],
      ["button", "thumb"],
      ["input", "scrub"],
      ["div", "overview"],
      ["div", "cells"],
      ["button", "cell"],
    ],
  },
  k: [
    "backdrop",
    "cell",
    "cells",
    "close",
    "column",
    "frame",
    "next",
    "overview",
    "pages",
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
    scale: [4, "scale-change", (x: X) => x.c.getState?.().scale, "defaultScale"],
    overview: [1, "overview-change", (x: X) => x.c.isOverview?.(), "defaultOverview"],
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
      panes: () => x.p("panes"),
      scale: () => ov(x.s, "scale"),
      defaultScale: x.p("defaultScale"),
      onScaleChange: (v: unknown) => ch(x.s, undefined, "scale", v),
      stripStep: () => x.p("stripStep"),
      stripSpeed: () => x.p("stripSpeed"),
      paused: () => x.p("paused"),
      overview: () => ov(x.s, "overview"),
      defaultOverview: x.p("defaultOverview"),
      onOverviewChange: (v: unknown) => ch(x.s, undefined, "overview", v),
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

  /** Has `single` pages read in parts, in the order of reading, each as large as fits. */
  declare panes: MediaViewerPanes | undefined;

  /**
   * How far a press at a side scrolls a strip, as a share of the view: 0.5 for half a screen.
   * Where it is given, Page Up, Page Down and Space go as far.
   */
  declare stripStep: number;

  /**
   * Has a strip go on by itself, at so many pixels a second. It waits while the reader touches
   * it, has a menu or the grid open, and stops at the end.
   */
  declare stripSpeed: number | undefined;

  /** Has the strip and the slideshow wait for as long. */
  declare paused: boolean;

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

  /** Shows the button that opens the grid of all pictures. */
  declare pages: boolean;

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
   * The scale now: setting it changes it without an event. Its attribute `scale` is where it
   * starts (how wide a strip is against its column, 0.5 to 4).
   */
  declare scale: number;

  /**
   * The overview now: setting it changes it without an event. Its attribute `overview` is where
   * it starts (whether the grid of all pictures shows).
   */
  declare overview: boolean;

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
