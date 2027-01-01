// Generated from packages/core/src/blueprint/components/media-bar.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated b58db239a51a25f4
import { mediaBarStrings, readDirection } from "@weiui/core";
import { createMediaBarController } from "@weiui/core/controllers";
import { effects } from "./runtime/effects.js";
import { attr, define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { hear, ls } from "./runtime/listens.js";
import { binding } from "./runtime/models.js";
import { nest } from "./runtime/nest.js";
import { locale } from "./runtime/provided.js";
import { el, lit, slot, slotted, text } from "./runtime/render.js";
import { defineSlider } from "./slider.js";

/** The events `<wui-media-bar>` and its parts dispatch. */
export interface WuiMediaBarEventMap extends HTMLElementEventMap {
  /**
   * MediaBar's `open`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  open: CustomEvent<unknown>;
  /**
   * MediaBar's `previous`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  previous: CustomEvent<unknown>;
  /**
   * MediaBar's `next`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  next: CustomEvent<unknown>;
  /**
   * MediaBar's `seek`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  seek: CustomEvent<unknown>;
}

/** MediaBar's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "media-bar",
  root: {
    n: "MediaBar",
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
            ["wui-media-bar", slotted(x, "middle") ? "wui-media-bar--middle" : undefined],
            {
              d: { "aria-label": attr(x, "aria-label") },
              s: { "--wui-media-bar-cover": x.p("coverSize") },
            },
          );
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            { m: ["div"], sl: ["cover", "title", "description", "aside"], r: "words" },
            (node: Element) => {
              w(x, node, undefined, ["wui-media-bar__words"]);
            },
            (pl: Place) => {
              if (slotted(x, "cover")) {
                el(
                  x,
                  pl,
                  "4",
                  { m: ["div"], sl: ["cover"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-media-bar__cover"]);
                  },
                  (pl: Place) => {
                    slot(x, pl, "cover");
                  },
                );
              } else {
              }
              if (ls(x, "open")) {
                el(
                  x,
                  pl,
                  "7",
                  { m: ["button"], sl: ["title", "description"], w: 1 },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-media-bar__open"], {
                      a: { type: "button" },
                      on: { click: () => x.emit("open") },
                    });
                  },
                  (pl: Place) => {
                    el(
                      x,
                      pl,
                      "8",
                      { m: ["span"], sl: ["title"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-media-bar__title"]);
                      },
                      (pl: Place) => {
                        slot(x, pl, "title", (pl: Place) => {
                          text(x, pl, "10", x.p("title"));
                        });
                      },
                    );
                    if (slotted(x, "description") || x.p("description") !== undefined) {
                      el(
                        x,
                        pl,
                        "12",
                        { m: ["span"], sl: ["description"] },
                        (node: Element) => {
                          w(x, node, undefined, ["wui-media-bar__description"]);
                        },
                        (pl: Place) => {
                          slot(x, pl, "description", (pl: Place) => {
                            text(x, pl, "14", x.p("description"));
                          });
                        },
                      );
                    } else {
                    }
                    if (x.p("openLabel") !== undefined) {
                      el(
                        x,
                        pl,
                        "16",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, ["wui-sr-only"]);
                        },
                        (pl: Place) => {
                          text(x, pl, "17", x.p("openLabel"));
                        },
                      );
                    } else {
                    }
                  },
                );
              } else {
                el(
                  x,
                  pl,
                  "18",
                  { m: ["div"], sl: ["title", "description"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-media-bar__open"]);
                  },
                  (pl: Place) => {
                    el(
                      x,
                      pl,
                      "19",
                      { m: ["span"], sl: ["title"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-media-bar__title"]);
                      },
                      (pl: Place) => {
                        slot(x, pl, "title", (pl: Place) => {
                          text(x, pl, "21", x.p("title"));
                        });
                      },
                    );
                    if (slotted(x, "description") || x.p("description") !== undefined) {
                      el(
                        x,
                        pl,
                        "23",
                        { m: ["span"], sl: ["description"] },
                        (node: Element) => {
                          w(x, node, undefined, ["wui-media-bar__description"]);
                        },
                        (pl: Place) => {
                          slot(x, pl, "description", (pl: Place) => {
                            text(x, pl, "25", x.p("description"));
                          });
                        },
                      );
                    } else {
                    }
                  },
                );
              }
              if (slotted(x, "aside")) {
                el(
                  x,
                  pl,
                  "27",
                  { m: ["div", "actions"], sl: ["aside"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-media-bar__aside"], {
                      a: { "data-part": "actions" },
                    });
                  },
                  (pl: Place) => {
                    slot(x, pl, "aside");
                  },
                );
              } else {
              }
            },
          );
          if (slotted(x, "middle")) {
            el(
              x,
              pl,
              "30",
              { m: ["div", "actions"], sl: ["middle"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-media-bar__middle"], { a: { "data-part": "actions" } });
              },
              (pl: Place) => {
                slot(x, pl, "middle");
              },
            );
          } else {
          }
          if (x.p("showTime") || slotted(x, "default")) {
            el(
              x,
              pl,
              "33",
              { m: ["div"], sl: ["default"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-media-bar__end"]);
              },
              (pl: Place) => {
                if (x.p("showTime")) {
                  el(
                    x,
                    pl,
                    "35",
                    { m: ["div"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-media-bar__time"]);
                    },
                    (pl: Place) => {
                      el(x, pl, "36", { m: ["span"], r: "time" });
                      el(
                        x,
                        pl,
                        "37",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
                        },
                        (pl: Place) => {
                          lit(x, pl, "38", "/");
                        },
                      );
                      el(x, pl, "39", { m: ["span"] }, undefined, (pl: Place) => {
                        text(x, pl, "40", x.c.getDurationText?.());
                      });
                    },
                  );
                } else {
                }
                if (slotted(x, "default")) {
                  el(
                    x,
                    pl,
                    "42",
                    { m: ["div", "actions"], sl: ["default"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-media-bar__actions"], {
                        a: { "data-part": "actions" },
                      });
                    },
                    (pl: Place) => {
                      slot(x, pl, "default");
                    },
                  );
                } else {
                }
              },
            );
          } else {
          }
          if (x.p("duration") !== undefined) {
            el(
              x,
              pl,
              "45",
              { m: ["div"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-media-bar__line"]);
              },
              (pl: Place) => {
                nest(
                  x,
                  pl,
                  "46",
                  "wui-slider",
                  {
                    variant: "line",
                    label: x.c.getProgressLabel?.(),
                    value: x.p("position") ?? 0,
                    max: x.p("duration"),
                    rate: x.p("rate") ?? 0,
                    readOnly: !ls(x, "seek"),
                    trackKey: x.p("trackKey"),
                    formatValueText: (...a: unknown[]) => x.c.formatValueText?.(...a),
                    formatHint: (...a: unknown[]) => x.c.formatTime?.(...a),
                    showTooltip: ls(x, "seek"),
                  },
                  {
                    valueCommit: (v: unknown) =>
                      (
                        ((...a: unknown[]) => x.c.seek?.(...a)) as
                          | ((v: unknown) => unknown)
                          | undefined
                      )?.(v),
                  },
                );
              },
            );
          } else {
          }
        },
      );
    },
    p: {
      position: [4],
      duration: [4],
      rate: [4, 0],
      trackKey: [6],
      formatValueText: [16],
      title: [2],
      description: [2],
      openLabel: [2],
      coverSize: [4, 40],
      showTime: [1, false],
    },
    rf: [
      ["words", ["div"]],
      ["time", ["span"]],
    ],
    b: [
      [
        effects,
        [
          { w: () => true, run: (x: X) => x.c.holdSwipe?.(x.ref("words")) },
          {
            f: (x: X) => (x.p("showTime") ? x.c.getRules?.() : undefined),
            run: (x: X) => x.c.holdTime?.(x.ref("time")),
          },
        ],
      ],
    ],
    sl: {
      cover: [["div", "root", 1]],
      title: [["div", "root", 1]],
      description: [["div", "root", 1]],
      aside: [["div", "root", 1]],
      middle: [["div", "root", 1]],
      default: [["div", "root", 1]],
    },
  },
  k: ["actions", "root"],
  al: { title: "mediaBarTitle" },
  ctl: (x: X) =>
    createMediaBarController({
      position: () => x.p("position"),
      duration: () => x.p("duration"),
      rate: () => x.p("rate"),
      trackKey: () => x.p("trackKey"),
      get formatValueText() {
        return x.p("formatValueText");
      },
      get onPrevious() {
        return ls(x, "previous") ? (d?: unknown) => x.emit("previous", d) : undefined;
      },
      get onNext() {
        return ls(x, "next") ? (d?: unknown) => x.emit("next", d) : undefined;
      },
      onSeek: (d?: unknown) => x.emit("seek", d),
      direction: readDirection,
      locale: () => locale(x.s.h),
      strings: () => mediaBarStrings,
    } as never),
  cb: binding,
  h: hear,
  names: ["aria-label"],
};

/**
 * `<wui-media-bar>`: MediaBar, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiMediaBarElement extends WuiElement<WuiMediaBarEventMap> {
  static override readonly family: Family = family;

  /** Where it was, in seconds, as it last started, stopped or jumped. It goes on by itself. */
  declare position: number | undefined;

  /** How long it is, in seconds. */
  declare duration: number | undefined;

  /** How fast it goes: 1 while it plays, 0 while it stands. */
  declare rate: number;

  /**
   * Which one plays: with another the clock is set anew, though it begins where the last one did.
   */
  declare trackKey: string | number | undefined;

  /** A time on its line as a screen reader says it: "1 minute 24 of 3 minutes 58". */
  declare formatValueText: ((seconds: number) => string) | undefined;

  /** What plays. */
  declare mediaBarTitle: string | undefined;

  /** Whose it is: a fainter line under it. */
  declare description: string | undefined;

  /** What a press on it does, read after its name ("open the player"). */
  declare openLabel: string | undefined;

  /** How wide its cover is, in pixels. */
  declare coverSize: number;

  /** How much has gone by and how long it is, where there is room. */
  declare showTime: boolean;
}

/** Registers `<wui-media-bar>`; safe to call more than once. */
export function defineMediaBar(): void {
  define("wui-media-bar", WuiMediaBarElement);
  defineSlider();
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-media-bar": WuiMediaBarElement;
  }
}
