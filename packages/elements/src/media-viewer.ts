// Generated from packages/core/src/blueprint/components/media-viewer.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 5bf8d54368204647
import {
  cssLength,
  type MediaViewerController,
  type MediaViewerItem,
  type MediaViewerLayout,
  type MediaViewerPanes,
  mediaViewerStrings,
  type ViewerPage,
  type ViewerPlaceNow,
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
  /** The chrome a user asked for. Cancelable: preventing it keeps the chrome as it was. */
  "chrome-change": CustomEvent<boolean>;
  /**
   * `onPlaceChange` as an event, for a page that sets no property: dispatched on its element each
   * time MediaViewer hands a place over, before the `onPlaceChange` set (if any) is called, with
   * the place as the detail; it bubbles.
   */
  "place-change": CustomEvent<{ place: ViewerPlaceNow }>;
  /**
   * `onLargeChange` as an event, for a page that sets no property: dispatched on its element each
   * time MediaViewer hands a large over, before the `onLargeChange` set (if any) is called, with
   * the large as the detail; it bubbles.
   */
  "large-change": CustomEvent<{ large: boolean }>;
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
          w(
            x,
            node,
            x.c.getRootProps?.(),
            [
              "wui-media-viewer",
              "wui-fills",
              "dark",
              x.p("framed") ? "wui-media-viewer--framed" : undefined,
            ],
            {
              s: {
                "--wui-media-viewer-row-gap": cssLength(x.p("stripGap") as never),
                "--wui-media-viewer-start": cssLength(x.p("stripStart") as never),
                "--wui-media-viewer-end": cssLength(x.p("stripEnd") as never),
              },
            },
          );
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            { m: ["div", "backdrop"], q: [["div", "ground"]], sl: ["ground"] },
            (node: Element) => {
              w(x, node, x.c.getBackdropProps?.(), ["wui-media-viewer__backdrop"]);
            },
            (pl: Place) => {
              if (slotted(x, "ground") || x.p("ambient")) {
                const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const v of list(of)) {
                    const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["behind", v]]));
                    const k1 = JSON.stringify((it(x1, "behind") as unknown as Dyn)?.key);
                    el(
                      x1,
                      pl,
                      `${k}.${k1}.5`,
                      { m: ["div", "ground"], sl: ["ground"] },
                      (node: Element) => {
                        w(x1, node, x1.c.getGroundProps?.(it(x1, "behind")), [
                          "wui-media-viewer__ground",
                        ]);
                      },
                      (pl: Place) => {
                        if (slotted(x1, "ground")) {
                        } else {
                          el(x1, pl, `${k}.${k1}.8`, { m: ["img"] }, (node: Element) => {
                            w(x1, node, undefined, [], {
                              a: {
                                src:
                                  ((it(x1, "behind") as unknown as Dyn)?.item as unknown as Dyn)
                                    ?.thumbnail ??
                                  ((it(x1, "behind") as unknown as Dyn)?.item as unknown as Dyn)
                                    ?.src,
                                alt: "",
                                decoding: "async",
                              },
                            });
                          });
                        }
                      },
                    );
                  }
                };
                each1(x, pl, "4", x.c.getGrounds?.());
              } else {
                hide(x, [["div", "ground"]]);
              }
            },
          );
          el(
            x,
            pl,
            "9",
            { m: ["div", "stage"], g: 1 },
            (node: Element) => {
              w(x, node, x.c.getStageProps?.(), ["wui-media-viewer__stage"]);
            },
            (pl: Place) => {
              if (x.c.isStrip?.()) {
                el(
                  x,
                  pl,
                  "11",
                  { m: ["div", "column"], g: 1 },
                  (node: Element) => {
                    w(x, node, x.c.getColumnProps?.(), ["wui-media-viewer__column"]);
                  },
                  (pl: Place) => {
                    el(x, pl, "12", { m: ["div", "space"] }, (node: Element) => {
                      w(x, node, x.c.getSpaceProps?.("before"), ["wui-media-viewer__space"]);
                    });
                    const each2 = (x: X, pl: Place, k: string, of: unknown): void =>
                      entries(
                        x,
                        pl,
                        k,
                        list(of).map((v) => {
                          const x2 = x.at(new Map<string, unknown>([...(x.i ?? []), ["page", v]]));
                          const k2 = JSON.stringify((it(x2, "page") as unknown as Dyn)?.key);
                          return [
                            k2,
                            () => {
                              el(
                                x2,
                                pl,
                                `${k}.${k2}.14`,
                                { m: ["div", "frame"], g: 1 },
                                (node: Element) => {
                                  w(x2, node, x2.c.getFrameProps?.(it(x2, "page")), [
                                    "wui-media-viewer__frame",
                                  ]);
                                },
                                (pl: Place) => {
                                  if ((it(x2, "page") as unknown as Dyn)?.near) {
                                    if (slotted(x2, "default")) {
                                      fill(x2, pl, {
                                        item: (it(x2, "page") as unknown as Dyn)?.item,
                                        index: (it(x2, "page") as unknown as Dyn)?.index,
                                      });
                                      hide(x2, [
                                        ["button", "retry"],
                                        ["img", "picture"],
                                      ]);
                                    } else {
                                      if (x2.c.isFailed?.(it(x2, "page"))) {
                                        el(
                                          x2,
                                          pl,
                                          `${k}.${k2}.19`,
                                          { m: ["button", "retry"] },
                                          (node: Element) => {
                                            w(x2, node, x2.c.getRetryProps?.(it(x2, "page")), [
                                              "wui-media-viewer__retry",
                                            ]);
                                          },
                                          (pl: Place) => {
                                            lit(x2, pl, `${k}.${k2}.20`, "↻");
                                          },
                                        );
                                        hide(x2, [["img", "picture"]]);
                                      } else {
                                        el(
                                          x2,
                                          pl,
                                          `${k}.${k2}.21`,
                                          { m: ["img", "picture"] },
                                          (node: Element) => {
                                            w(x2, node, x2.c.getPictureProps?.(it(x2, "page")), [
                                              "wui-media-viewer__picture",
                                            ]);
                                          },
                                        );
                                        hide(x2, [["button", "retry"]]);
                                      }
                                    }
                                    if (slotted(x2, "overlay")) {
                                      el(
                                        x2,
                                        pl,
                                        `${k}.${k2}.23`,
                                        { m: ["div"], sl: ["overlay"] },
                                        (node: Element) => {
                                          w(x2, node, undefined, ["wui-media-viewer__overlay"]);
                                        },
                                      );
                                    } else {
                                    }
                                  } else {
                                    hide(x2, [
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
                    each2(x, pl, "13", x.c.getPages?.());
                    el(x, pl, "25", { m: ["div", "space"] }, (node: Element) => {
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
                  "26",
                  { m: ["div", "track"], g: 1 },
                  (node: Element) => {
                    w(x, node, x.c.getTrackProps?.(), ["wui-media-viewer__track"]);
                  },
                  (pl: Place) => {
                    const each3 = (x: X, pl: Place, k: string, of: unknown): void => {
                      for (const v of list(of)) {
                        const x3 = x.at(new Map<string, unknown>([...(x.i ?? []), ["sheet", v]]));
                        const k3 = JSON.stringify((it(x3, "sheet") as unknown as Dyn)?.key);
                        el(
                          x3,
                          pl,
                          `${k}.${k3}.28`,
                          { m: ["div", "slide"], g: 1 },
                          (node: Element) => {
                            w(x3, node, x3.c.getSlideProps?.(it(x3, "sheet")), [
                              "wui-media-viewer__slide",
                            ]);
                          },
                          (pl: Place) => {
                            el(
                              x3,
                              pl,
                              `${k}.${k3}.29`,
                              { m: ["div", "zoom"], g: 1 },
                              (node: Element) => {
                                w(x3, node, x3.c.getZoomProps?.(it(x3, "sheet")), [
                                  "wui-media-viewer__zoom",
                                ]);
                              },
                              (pl: Place) => {
                                const each4 = (x: X, pl: Place, k: string, of: unknown): void =>
                                  entries(
                                    x,
                                    pl,
                                    k,
                                    list(of).map((v) => {
                                      const x4 = x.at(
                                        new Map<string, unknown>([...(x.i ?? []), ["page", v]]),
                                      );
                                      const k4 = JSON.stringify(
                                        (it(x4, "page") as unknown as Dyn)?.key,
                                      );
                                      return [
                                        k4,
                                        () => {
                                          el(
                                            x4,
                                            pl,
                                            `${k}.${k4}.31`,
                                            { m: ["div", "frame"], g: 1 },
                                            (node: Element) => {
                                              w(x4, node, x4.c.getFrameProps?.(it(x4, "page")), [
                                                "wui-media-viewer__frame",
                                              ]);
                                            },
                                            (pl: Place) => {
                                              if ((it(x4, "page") as unknown as Dyn)?.near) {
                                                if (slotted(x4, "default")) {
                                                  fill(x4, pl, {
                                                    item: (it(x4, "page") as unknown as Dyn)?.item,
                                                    index: (it(x4, "page") as unknown as Dyn)
                                                      ?.index,
                                                  });
                                                  hide(x4, [
                                                    ["button", "retry"],
                                                    ["img", "picture"],
                                                  ]);
                                                } else {
                                                  if (x4.c.isFailed?.(it(x4, "page"))) {
                                                    el(
                                                      x4,
                                                      pl,
                                                      `${k}.${k4}.36`,
                                                      { m: ["button", "retry"] },
                                                      (node: Element) => {
                                                        w(
                                                          x4,
                                                          node,
                                                          x4.c.getRetryProps?.(it(x4, "page")),
                                                          ["wui-media-viewer__retry"],
                                                        );
                                                      },
                                                      (pl: Place) => {
                                                        lit(x4, pl, `${k}.${k4}.37`, "↻");
                                                      },
                                                    );
                                                    hide(x4, [["img", "picture"]]);
                                                  } else {
                                                    el(
                                                      x4,
                                                      pl,
                                                      `${k}.${k4}.38`,
                                                      { m: ["img", "picture"] },
                                                      (node: Element) => {
                                                        w(
                                                          x4,
                                                          node,
                                                          x4.c.getPictureProps?.(it(x4, "page")),
                                                          ["wui-media-viewer__picture"],
                                                        );
                                                      },
                                                    );
                                                    hide(x4, [["button", "retry"]]);
                                                  }
                                                }
                                                if (slotted(x4, "overlay")) {
                                                  el(
                                                    x4,
                                                    pl,
                                                    `${k}.${k4}.40`,
                                                    { m: ["div"], sl: ["overlay"] },
                                                    (node: Element) => {
                                                      w(x4, node, undefined, [
                                                        "wui-media-viewer__overlay",
                                                      ]);
                                                    },
                                                  );
                                                } else {
                                                }
                                              } else {
                                                hide(x4, [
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
                                each4(
                                  x3,
                                  pl,
                                  `${k}.${k3}.30`,
                                  (it(x3, "sheet") as unknown as Dyn)?.pages,
                                );
                              },
                            );
                          },
                        );
                      }
                    };
                    each3(x, pl, "27", x.c.getSheets?.());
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
            "42",
            {
              m: ["div"],
              q: [
                ["button", "pages"],
                ["button", "play"],
                ["button", "close"],
              ],
              sl: ["top", "count", "actions"],
            },
            (node: Element) => {
              w(x, node, undefined, ["wui-media-viewer__bar", "wui-media-viewer__bar--top"]);
            },
            (pl: Place) => {
              if (slotted(x, "top")) {
                const each5 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const v of list(of)) {
                    const x5 = x.at(new Map<string, unknown>([...(x.i ?? []), ["current", v]]));
                    const k5 = JSON.stringify("current");
                    el(x5, pl, `${k}.${k5}.45`, { m: ["div"], sl: ["top"] }, (node: Element) => {
                      w(x5, node, undefined, ["wui-media-viewer__own"]);
                    });
                  }
                };
                each5(x, pl, "44", x.c.getCurrent?.());
                hide(x, [
                  ["button", "pages"],
                  ["button", "play"],
                  ["button", "close"],
                ]);
              } else {
                el(
                  x,
                  pl,
                  "47",
                  { m: ["span"], sl: ["count"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-media-viewer__count"], {
                      a: { "aria-live": "polite" },
                    });
                  },
                  (pl: Place) => {
                    if (slotted(x, "count")) {
                      const each6 = (x: X, pl: Place, k: string, of: unknown): void => {
                        for (const v of list(of)) {
                          const x6 = x.at(
                            new Map<string, unknown>([...(x.i ?? []), ["current", v]]),
                          );
                          const k6 = JSON.stringify("current");
                          el(
                            x6,
                            pl,
                            `${k}.${k6}.50`,
                            { m: ["div"], sl: ["count"] },
                            (node: Element) => {
                              w(x6, node, undefined, ["wui-media-viewer__own"]);
                            },
                          );
                        }
                      };
                      each6(x, pl, "49", x.c.getCurrent?.());
                    } else {
                      if (x.c.hasCount?.()) {
                        text(x, pl, "53", x.c.getCountText?.());
                      } else {
                      }
                    }
                  },
                );
                if (slotted(x, "actions")) {
                  const each7 = (x: X, pl: Place, k: string, of: unknown): void => {
                    for (const v of list(of)) {
                      const x7 = x.at(new Map<string, unknown>([...(x.i ?? []), ["current", v]]));
                      const k7 = JSON.stringify("current");
                      el(
                        x7,
                        pl,
                        `${k}.${k7}.56`,
                        { m: ["div"], sl: ["actions"] },
                        (node: Element) => {
                          w(x7, node, undefined, ["wui-media-viewer__actions"]);
                        },
                      );
                    }
                  };
                  each7(x, pl, "55", x.c.getCurrent?.());
                } else {
                }
                if (x.p("pages")) {
                  el(
                    x,
                    pl,
                    "59",
                    { m: ["button", "pages"] },
                    (node: Element) => {
                      w(x, node, x.c.getPagesProps?.(), ["wui-media-viewer__button"]);
                    },
                    (pl: Place) => {
                      lit(x, pl, "60", "▦");
                    },
                  );
                } else {
                  hide(x, [["button", "pages"]]);
                }
                if (x.p("slideshow")) {
                  el(
                    x,
                    pl,
                    "62",
                    { m: ["button", "play"] },
                    (node: Element) => {
                      w(x, node, x.c.getPlayProps?.(), ["wui-media-viewer__button"]);
                    },
                    (pl: Place) => {
                      if (x.c.isPlaying?.()) {
                        lit(x, pl, "64", "❚❚");
                      } else {
                        lit(x, pl, "65", "▶");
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
                    "67",
                    { m: ["button", "close"] },
                    (node: Element) => {
                      w(x, node, x.c.getCloseProps?.(), ["wui-media-viewer__button"]);
                    },
                    (pl: Place) => {
                      advance(
                        pl,
                        make(x, pl, "68", () => closeIcon(x.s.h.ownerDocument)),
                      );
                    },
                  );
                } else {
                  hide(x, [["button", "close"]]);
                }
              }
            },
          );
          if (!x.c.isStrip?.()) {
            el(
              x,
              pl,
              "70",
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
                  make(x, pl, "71", () => chevronLeftIcon(x.s.h.ownerDocument)),
                );
              },
            );
            el(
              x,
              pl,
              "72",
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
                  make(x, pl, "73", () => chevronLeftIcon(x.s.h.ownerDocument)),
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
            "74",
            {
              m: ["div"],
              q: [
                ["div", "rail"],
                ["button", "thumb"],
                ["input", "scrub"],
              ],
              sl: ["bottom", "caption", "thumb"],
            },
            (node: Element) => {
              w(x, node, undefined, ["wui-media-viewer__bar", "wui-media-viewer__bar--bottom"]);
            },
            (pl: Place) => {
              if (slotted(x, "bottom")) {
                const each8 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const v of list(of)) {
                    const x8 = x.at(new Map<string, unknown>([...(x.i ?? []), ["current", v]]));
                    const k8 = JSON.stringify("current");
                    el(x8, pl, `${k}.${k8}.77`, { m: ["div"], sl: ["bottom"] }, (node: Element) => {
                      w(x8, node, undefined, ["wui-media-viewer__own"]);
                    });
                  }
                };
                each8(x, pl, "76", x.c.getCurrent?.());
                hide(x, [
                  ["div", "rail"],
                  ["button", "thumb"],
                  ["input", "scrub"],
                ]);
              } else {
                const each9 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const v of list(of)) {
                    const x9 = x.at(new Map<string, unknown>([...(x.i ?? []), ["current", v]]));
                    const k9 = JSON.stringify("current");
                    if (
                      slotted(x9, "caption") ||
                      ((it(x9, "current") as unknown as Dyn)?.item as unknown as Dyn)?.caption !==
                        undefined
                    ) {
                      el(
                        x9,
                        pl,
                        `${k}.${k9}.81`,
                        { m: ["div"], sl: ["caption"] },
                        (node: Element) => {
                          w(x9, node, undefined, ["wui-media-viewer__caption"]);
                        },
                        (pl: Place) => {
                          if (slotted(x9, "caption")) {
                          } else {
                            text(
                              x9,
                              pl,
                              `${k}.${k9}.84`,
                              ((it(x9, "current") as unknown as Dyn)?.item as unknown as Dyn)
                                ?.caption,
                            );
                          }
                        },
                      );
                    } else {
                    }
                  }
                };
                each9(x, pl, "79", x.c.getCurrent?.());
                if (x.p("rail")) {
                  el(
                    x,
                    pl,
                    "86",
                    { m: ["div", "rail"], q: [["button", "thumb"]], sl: ["thumb"] },
                    (node: Element) => {
                      w(x, node, x.c.getRailProps?.(), ["wui-media-viewer__rail"]);
                    },
                    (pl: Place) => {
                      el(
                        x,
                        pl,
                        "87",
                        { m: ["div"], q: [["button", "thumb"]], sl: ["thumb"] },
                        (node: Element) => {
                          w(x, node, undefined, ["wui-media-viewer__thumbs"]);
                        },
                        (pl: Place) => {
                          const each10 = (x: X, pl: Place, k: string, of: unknown): void => {
                            for (const v of list(of)) {
                              const x10 = x.at(
                                new Map<string, unknown>([...(x.i ?? []), ["small", v]]),
                              );
                              const k10 = JSON.stringify((it(x10, "small") as unknown as Dyn)?.key);
                              el(
                                x10,
                                pl,
                                `${k}.${k10}.89`,
                                { m: ["button", "thumb"], sl: ["thumb"] },
                                (node: Element) => {
                                  w(x10, node, x10.c.getThumbProps?.(it(x10, "small")), [
                                    "wui-media-viewer__thumb",
                                  ]);
                                },
                                (pl: Place) => {
                                  if (slotted(x10, "thumb")) {
                                  } else {
                                    if (
                                      ((it(x10, "small") as unknown as Dyn)?.item as unknown as Dyn)
                                        ?.thumbnail !== undefined
                                    ) {
                                      el(
                                        x10,
                                        pl,
                                        `${k}.${k10}.93`,
                                        { m: ["img"] },
                                        (node: Element) => {
                                          w(x10, node, undefined, [], {
                                            a: {
                                              src: (
                                                (it(x10, "small") as unknown as Dyn)
                                                  ?.item as unknown as Dyn
                                              )?.thumbnail,
                                              alt: "",
                                              decoding: "async",
                                            },
                                          });
                                        },
                                      );
                                    } else {
                                      text(
                                        x10,
                                        pl,
                                        `${k}.${k10}.94`,
                                        math("+", (it(x10, "small") as unknown as Dyn)?.index, 1),
                                      );
                                    }
                                  }
                                },
                              );
                            }
                          };
                          each10(x, pl, "88", x.c.getThumbs?.());
                        },
                      );
                    },
                  );
                } else {
                  hide(x, [
                    ["div", "rail"],
                    ["button", "thumb"],
                  ]);
                }
                if (x.p("scrubber")) {
                  el(x, pl, "96", { m: ["input", "scrub"] }, (node: Element) => {
                    w(x, node, x.c.getScrubProps?.(), ["wui-media-viewer__scrub"]);
                  });
                } else {
                  hide(x, [["input", "scrub"]]);
                }
              }
            },
          );
          if (x.c.isOverview?.()) {
            el(
              x,
              pl,
              "98",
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
                  "99",
                  { m: ["div", "cells"], q: [["button", "cell"]], sl: ["cell"] },
                  (node: Element) => {
                    w(x, node, x.c.getCellsProps?.(), ["wui-media-viewer__cells"]);
                  },
                  (pl: Place) => {
                    const each11 = (x: X, pl: Place, k: string, of: unknown): void => {
                      for (const v of list(of)) {
                        const x11 = x.at(new Map<string, unknown>([...(x.i ?? []), ["place", v]]));
                        const k11 = JSON.stringify((it(x11, "place") as unknown as Dyn)?.key);
                        el(
                          x11,
                          pl,
                          `${k}.${k11}.101`,
                          { m: ["button", "cell"], sl: ["cell"] },
                          (node: Element) => {
                            w(x11, node, x11.c.getCellProps?.(it(x11, "place")), [
                              "wui-media-viewer__cell",
                            ]);
                          },
                          (pl: Place) => {
                            if (slotted(x11, "cell")) {
                            } else {
                              if (
                                ((it(x11, "place") as unknown as Dyn)?.item as unknown as Dyn)
                                  ?.thumbnail !== undefined
                              ) {
                                el(x11, pl, `${k}.${k11}.105`, { m: ["img"] }, (node: Element) => {
                                  w(x11, node, undefined, [], {
                                    a: {
                                      src: (
                                        (it(x11, "place") as unknown as Dyn)?.item as unknown as Dyn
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
                              x11,
                              pl,
                              `${k}.${k11}.106`,
                              { m: ["span"] },
                              (node: Element) => {
                                w(x11, node, undefined, ["wui-media-viewer__number"]);
                              },
                              (pl: Place) => {
                                text(
                                  x11,
                                  pl,
                                  `${k}.${k11}.107`,
                                  x11.c.getCellNumber?.(it(x11, "place")),
                                );
                              },
                            );
                          },
                        );
                      }
                    };
                    each11(x, pl, "100", x.c.getCells?.());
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
      defaultChrome: [1, true, undefined, "chrome"],
      chromeDelay: [4],
      apart: [8],
      defaultPlace: [16],
      onPlaceChange: [16],
      tapSides: [1, false],
      onTap: [16],
      quickTap: [1, false],
      onLargeChange: [16],
      onPastEnd: [16],
      origin: [16],
      label: [2],
      ambient: [1, false],
      framed: [1, false],
      stripGap: [6],
      stripStart: [6],
      stripEnd: [6],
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
      ground: [
        ["div", "ground"],
        ["div", "backdrop"],
        ["div", "root", 1],
      ],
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
      top: [["div", "root", 1]],
      count: [["div", "root", 1]],
      actions: [["div", "root", 1]],
      bottom: [["div", "root", 1]],
      caption: [["div", "root", 1]],
      thumb: [
        ["button", "thumb"],
        ["div", "rail"],
        ["div", "root", 1],
      ],
      cell: [
        ["button", "cell"],
        ["div", "cells"],
        ["div", "overview"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["div", "backdrop"],
      ["div", "ground"],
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
      ["div", "rail"],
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
    "ground",
    "next",
    "overview",
    "pages",
    "picture",
    "play",
    "previous",
    "rail",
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
    chrome: [1, "chrome-change", (x: X) => x.c.isChrome?.(), "defaultChrome"],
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
      chrome: () => ov(x.s, "chrome"),
      defaultChrome: x.p("defaultChrome"),
      onChromeChange: (v: unknown) => ch(x.s, undefined, "chrome", v),
      chromeDelay: () => x.p("chromeDelay"),
      apart: () => x.p("apart"),
      defaultPlace: x.p("defaultPlace"),
      get onPlaceChange() {
        const given = x.p("onPlaceChange") as ((...args: unknown[]) => unknown) | undefined;
        return (place: unknown) => {
          x.emit("place-change", { place });
          return given?.(place);
        };
      },
      tapSides: () => x.p("tapSides"),
      get onTap() {
        return x.p("onTap");
      },
      quickTap: () => x.p("quickTap"),
      get onLargeChange() {
        const given = x.p("onLargeChange") as ((...args: unknown[]) => unknown) | undefined;
        return (large: unknown) => {
          x.emit("large-change", { large });
          return given?.(large);
        };
      },
      get onClose() {
        return ls(x, "close") ? (d?: unknown) => x.emit("close", d) : undefined;
      },
      get onPastEnd() {
        const given = x.p("onPastEnd") as ((...args: unknown[]) => unknown) | undefined;
        if (given === undefined && !ls(x, "past-end")) return undefined;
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

  /**
   * Has that go by itself: so many milliseconds after the last move or key, and while a picture
   * is larger. It comes back with the mouse, a key or a press.
   */
  declare chromeDelay: number | undefined;

  /** The pictures that stand alone in a spread, by their IDs: those after them pair anew. */
  declare apart: readonly string[] | undefined;

  /** Called with the place as the reader comes to rest at another. */
  declare onPlaceChange: ((place: ViewerPlaceNow) => void) | undefined;

  /** Whether a press near a side turns, and only one in the middle shows or hides the bars. */
  declare tapSides: boolean;

  /**
   * A single press on the pictures, at a share of the width and the height. Answering `true`
   * takes it over.
   */
  declare onTap: ((x: number, y: number) => boolean) | undefined;

  /**
   * Has a press answered at once: a second one right after it is a press of its own, and makes
   * nothing larger. For who goes on by pressing.
   */
  declare quickTap: boolean;

  /** The picture became larger than its place, or fits it again. */
  declare onLargeChange: ((large: boolean) => void) | undefined;

  /** A turn past the last picture (1), or before the first (-1): another chapter. */
  declare onPastEnd: ((way: 1 | -1) => void) | undefined;

  /** The element a picture was opened from, which it comes out of and goes back into. */
  declare origin: ((item: MediaViewerItem, index: number) => unknown) | undefined;

  /** What it is, for a screen reader. */
  declare label: string | undefined;

  /**
   * Has a soft blur of the picture itself (its `thumbnail`) behind it, in place of the dark. The
   * `ground` slot can stand in for what is blurred.
   */
  declare ambient: boolean;

  /**
   * On a large screen the picture stands between what lies over it, with room for that; one made
   * larger still has all of it.
   */
  declare framed: boolean;

  /** The room between the pictures of a strip; a number is pixels. */
  declare stripGap: string | number | undefined;

  /**
   * The room over the first picture of a strip, for the bar above; a number is pixels. Default:
   * none, and with `framed` as tall as that bar.
   */
  declare stripStart: string | number | undefined;

  /**
   * The room under the last picture of a strip, for the bar below; a number is pixels. Default:
   * 80, and with `framed` as tall as that bar.
   */
  declare stripEnd: string | number | undefined;

  /**
   * Shows a rail of small pictures, the one that is looked at in its middle: a finger or the
   * wheel goes along all of them.
   */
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

  /**
   * The chrome now: setting it changes it without an event. Its attribute `chrome` is where it
   * starts (whether what lies over the pictures shows).
   */
  declare chrome: boolean;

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

  /** Core's method of this name; it does nothing until the element is on the page. */
  getPlace(...given: Parameters<MediaViewerController["getPlace"]>): void {
    (stateOf(this)?.c as MediaViewerController | undefined)?.getPlace(...given);
  }

  /** Core's method of this name; it does nothing until the element is on the page. */
  getScroller(...given: Parameters<MediaViewerController["getScroller"]>): void {
    (stateOf(this)?.c as MediaViewerController | undefined)?.getScroller(...given);
  }

  /** Core's method of this name; it does nothing until the element is on the page. */
  setChrome(...given: Parameters<MediaViewerController["setChrome"]>): void {
    (stateOf(this)?.c as MediaViewerController | undefined)?.setChrome(...given);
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
