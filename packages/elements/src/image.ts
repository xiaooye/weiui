// Generated from packages/core/src/blueprint/components/image.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 8a209a8109f7d320
import { cssLength, type ImageFit, imageNameOf, imageStrings, imageToneOf } from "@weiui/core";
import { createImageController } from "@weiui/core/controllers";
import { effects } from "./runtime/effects.js";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { retryIcon } from "./runtime/glyphs.js";
import { hear, ls } from "./runtime/listens.js";
import { binding } from "./runtime/models.js";
import { advance, el, hide, lit, make, slot, slotted, text, unslot } from "./runtime/render.js";

/** The events `<wui-image>` and its parts dispatch. */
export interface WuiImageEventMap extends HTMLElementEventMap {
  /**
   * Image's `retry`, dispatched on its element; it bubbles. The detail is what Core reports with
   * it.
   */
  retry: CustomEvent<unknown>;
  /**
   * Image's `badge`, dispatched on its element; it bubbles. The detail is what Core reports with
   * it.
   */
  badge: CustomEvent<unknown>;
}

/** Image's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "image",
  root: {
    n: "Image",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["span", "root", 1] },
        (node: Element) => {
          w(
            x,
            node,
            x.c.getRootProps?.(),
            [
              "wui-image",
              x.p("soft") ? "wui-image--soft" : undefined,
              x.p("width") !== undefined ? "wui-image--sized" : undefined,
              !(x.p("ratio") !== undefined) && (x.p("fit") as unknown) === "auto"
                ? "wui-image--natural"
                : undefined,
              !(x.p("ratio") !== undefined) && !((x.p("fit") as unknown) === "auto")
                ? "wui-image--fill"
                : undefined,
              (
                {
                  none: "wui-image--radius-none",
                  sm: "wui-image--radius-sm",
                  base: "wui-image--radius-base",
                  lg: "wui-image--radius-lg",
                  full: "wui-image--radius-full",
                } as Record<string, string>
              )[String(x.p("radius") ?? "md")],
              ({ bottom: "wui-image--fade-bottom" } as Record<string, string>)[
                String(x.p("fade") ?? "none")
              ],
              ({ white: "wui-image--ground-white" } as Record<string, string>)[
                String(x.p("ground") ?? "sunken")
              ],
            ],
            {
              s: {
                "--wui-image-width": cssLength(x.p("width") as never),
                "--wui-image-ratio": x.p("ratio"),
              },
            },
          );
        },
        (pl: Place) => {
          if (x.c.isShown?.()) {
            if (x.p("placeholder")) {
              el(x, pl, "4", { m: ["span"] }, (node: Element) => {
                w(x, node, undefined, ["wui-image__placeholder"], { a: { "aria-hidden": "true" } });
              });
            } else {
            }
            el(x, pl, "5", { m: ["img", "picture"], r: "picture" }, (node: Element) => {
              w(x, node, x.c.getPictureProps?.(), ["wui-image__picture"]);
            });
            hide(x, [["span", "fallback"]]);
            unslot(x, ["fallback"]);
          } else {
            el(
              x,
              pl,
              "6",
              { m: ["span", "fallback"], sl: ["fallback"] },
              (node: Element) => {
                w(x, node, x.c.getFallbackProps?.(), ["wui-image__fallback"], {
                  a: {
                    "data-tone":
                      x.p("fallbackText") !== undefined &&
                      (x.p("fallbackTone") as unknown) === "name"
                        ? imageToneOf(x.p("fallbackText") as never)
                        : undefined,
                  },
                });
              },
              (pl: Place) => {
                slot(x, pl, "fallback", (pl: Place) => {
                  if (x.p("fallbackText") !== undefined) {
                    el(
                      x,
                      pl,
                      "9",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, [
                          "wui-image__name",
                          (x.p("fallbackDirection") as unknown) === "vertical"
                            ? "wui-image__name--vertical"
                            : undefined,
                        ]);
                      },
                      (pl: Place) => {
                        text(
                          x,
                          pl,
                          "10",
                          imageNameOf(
                            x.p("fallbackText") as never,
                            x.p("fallbackDirection") as never,
                          ),
                        );
                      },
                    );
                  } else {
                  }
                });
                if (
                  x.c.isFailed?.() &&
                  !x.c.isRetryable?.() &&
                  !(slotted(x, "fallback") || x.p("fallbackText") !== undefined)
                ) {
                  el(
                    x,
                    pl,
                    "12",
                    { m: ["span"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-image__message"]);
                    },
                    (pl: Place) => {
                      el(
                        x,
                        pl,
                        "13",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, ["wui-image__words"]);
                        },
                        (pl: Place) => {
                          text(x, pl, "14", imageStrings.failed);
                        },
                      );
                    },
                  );
                } else {
                }
              },
            );
            hide(x, [["img", "picture"]]);
          }
          if (x.c.isRetryable?.()) {
            el(
              x,
              pl,
              "16",
              { m: ["button", "retry"] },
              (node: Element) => {
                w(x, node, x.c.getRetryProps?.(), ["wui-image__retry"]);
              },
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "17",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, [
                      "wui-image__message",
                      slotted(x, "fallback") || x.p("fallbackText") !== undefined
                        ? "wui-image__message--corner"
                        : undefined,
                    ]);
                  },
                  (pl: Place) => {
                    advance(
                      pl,
                      make(x, pl, "18", () => retryIcon(x.s.h.ownerDocument)),
                    );
                    el(
                      x,
                      pl,
                      "19",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-image__words"]);
                      },
                      (pl: Place) => {
                        if (x.p("alt")) {
                          el(
                            x,
                            pl,
                            "21",
                            { m: ["span"] },
                            (node: Element) => {
                              w(x, node, undefined, ["wui-sr-only"]);
                            },
                            (pl: Place) => {
                              text(x, pl, "22", x.p("alt"));
                            },
                          );
                          lit(x, pl, "23", " ");
                        } else {
                        }
                        text(x, pl, "24", imageStrings.retry);
                      },
                    );
                  },
                );
              },
            );
          } else {
            hide(x, [["button", "retry"]]);
          }
          if (x.p("scrim") !== undefined) {
            el(x, pl, "26", { m: ["span"] }, (node: Element) => {
              w(x, node, undefined, ["wui-image__scrim"], { s: { opacity: x.p("scrim") } });
            });
          } else {
          }
          if (slotted(x, "default")) {
            el(
              x,
              pl,
              "28",
              { m: ["span", "layer"], sl: ["default"] },
              (node: Element) => {
                w(x, node, x.c.getLayerProps?.(), ["wui-image__layer"]);
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
          } else {
            hide(x, [["span", "layer"]]);
          }
          if (x.p("progress")) {
            el(x, pl, "31", { m: ["span"] }, (node: Element) => {
              w(x, node, undefined, ["wui-image__progress"], {
                a: { "aria-hidden": "true" },
                s: { "--wui-image-progress": x.p("progress") },
              });
            });
          } else {
          }
          if (slotted(x, "badge") || x.p("badge") !== undefined) {
            if (ls(x, "badge")) {
              el(
                x,
                pl,
                "34",
                { m: ["button", "badge"], sl: ["badge"] },
                (node: Element) => {
                  w(x, node, x.c.getBadgeProps?.(), [
                    "wui-image__badge",
                    (x.p("badgeTone") as unknown) === "danger"
                      ? "wui-image__badge--danger"
                      : undefined,
                  ]);
                },
                (pl: Place) => {
                  slot(x, pl, "badge", (pl: Place) => {
                    text(x, pl, "36", x.p("badge"));
                  });
                },
              );
              hide(x, [["span", "badge"]]);
            } else {
              el(
                x,
                pl,
                "37",
                { m: ["span", "badge"], sl: ["badge"] },
                (node: Element) => {
                  w(x, node, x.c.getBadgeProps?.(), [
                    "wui-image__badge",
                    (x.p("badgeTone") as unknown) === "danger"
                      ? "wui-image__badge--danger"
                      : undefined,
                  ]);
                },
                (pl: Place) => {
                  slot(x, pl, "badge", (pl: Place) => {
                    text(x, pl, "39", x.p("badge"));
                  });
                },
              );
              hide(x, [["button", "badge"]]);
            }
          } else {
            hide(x, [
              ["button", "badge"],
              ["span", "badge"],
            ]);
          }
        },
      );
    },
    p: {
      src: [2],
      srcSet: [2],
      placeholder: [2],
      sizes: [2],
      alt: [2],
      ratio: [6],
      fit: [2, "auto"],
      position: [2],
      loading: [2, "lazy"],
      priority: [1, false],
      width: [6],
      fallbackText: [2],
      fallbackDirection: [2, "horizontal"],
      fallbackTone: [2, "default"],
      badge: [2, undefined, ["span", "badge"]],
      badgeTone: [2, "default"],
      progress: [4],
      soft: [1, false],
      scrim: [4],
      radius: [2, "md"],
      fade: [2, "none"],
      ground: [2, "sunken"],
    },
    rf: [["picture", ["img", "picture"]]],
    b: [
      [
        effects,
        [
          { w: (x: X) => x.c.isShown?.(), run: (x: X) => x.c.appear?.(x.ref("picture")) },
          { f: (x: X) => x.p("src"), run: (x: X) => x.c.reset?.() },
        ],
      ],
    ],
    sl: {
      fallback: [
        ["span", "fallback"],
        ["span", "root", 1],
      ],
      default: [
        ["span", "layer"],
        ["span", "root", 1],
      ],
      badge: [
        ["button", "badge"],
        ["span", "root", 1],
      ],
    },
    pe: [
      ["img", "picture"],
      ["span", "fallback"],
      ["button", "retry"],
      ["span", "layer"],
      ["button", "badge"],
      ["span", "badge"],
    ],
  },
  k: ["badge", "fallback", "layer", "picture", "retry", "root"],
  ctl: (x: X) =>
    createImageController({
      src: () => x.p("src"),
      srcSet: () => x.p("srcSet"),
      placeholder: () => x.p("placeholder"),
      sizes: () => x.p("sizes"),
      alt: () => x.p("alt"),
      ratio: () => x.p("ratio"),
      fit: () => x.p("fit"),
      position: () => x.p("position"),
      loading: () => x.p("loading"),
      priority: () => x.p("priority"),
      get onRetry() {
        return ls(x, "retry") ? (d?: unknown) => x.emit("retry", d) : undefined;
      },
      get onBadge() {
        return ls(x, "badge") ? (d?: unknown) => x.emit("badge", d) : undefined;
      },
    } as never),
  cb: binding,
  h: hear,
};

/**
 * `<wui-image>`: Image, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiImageElement extends WuiElement<WuiImageEventMap> {
  static override readonly family: Family = family;

  /** The picture. Without it, the frame holds what stands in for it. */
  declare src: string | undefined;

  /** The same picture in other sizes, for the browser to choose from. */
  declare srcSet: string | undefined;

  /**
   * A colour or the `data:` URL of a tiny picture, blurred to fill the frame until the picture is
   * decoded.
   */
  declare placeholder: string | undefined;

  /** How wide the picture is shown, for the browser to choose from `srcSet`. */
  declare sizes: string | undefined;

  /** What the picture shows. Empty, it is decoration, and a screen reader passes over it. */
  declare alt: string | undefined;

  /**
   * The frame's width over its height: `3 / 4`, or `"16 / 9"`. The frame keeps it before the
   * picture comes and if it never does. Without it the picture keeps its own shape or, with `fit`
   * given as `cover` or `contain`, fills the box it is in.
   */
  declare ratio: number | string | undefined;

  /**
   * How a picture of another shape sits in the frame: whole (`contain`), or filling it and cut
   * (`cover`). `auto` cuts one that is within a tenth of the frame's shape, and keeps any other
   * whole.
   */
  declare fit: ImageFit;

  /** The part of the picture a cut keeps, as CSS `object-position`: `"50% 30%"`. */
  declare position: string | undefined;

  /** `lazy` waits until the picture is near the screen. */
  declare loading: "lazy" | "eager";

  /** For a picture the page is about: it is loaded at once, before the others. */
  declare priority: boolean;

  /** Its width: pixels, or a CSS length. Default: all of its container's. */
  declare width: string | number | undefined;

  /**
   * A name written in the place of a picture there is none of, or that did not load; the
   * `fallback` slot can stand in for it.
   */
  declare fallbackText: string | undefined;

  /** How `fallbackText` is written: across, or down as on a book, its first eight letters. */
  declare fallbackDirection: "horizontal" | "vertical";

  /**
   * The colour behind `fallbackText`: the frame's own, or one of eight, always the same for the
   * same name.
   */
  declare fallbackTone: "default" | "name";

  /**
   * A few words in its top corner: how many, how long. A button where `onBadge` is given; the
   * `badge` slot can stand in for it.
   */
  declare badge: string | undefined;

  /** `danger` for what is about to end. */
  declare badgeTone: "default" | "danger";

  /** How far the reader has got, from 0 to 1: a line along its bottom edge, none at 0. */
  declare progress: number | undefined;

  /** Out of focus and dimmed: the ground of the words that lie on it, in its own colors. */
  declare soft: boolean;

  /** How much it is darkened, from 0 to 1, for what lies on it to be read. */
  declare scrim: number | undefined;

  /** @remarks Its corners, from the theme; `none` for a picture that runs from edge to edge. */
  declare radius: "none" | "sm" | "base" | "md" | "lg" | "full";

  /** @remarks `bottom` lets its lower part run out into the page, on a dark theme only. */
  declare fade: "none" | "bottom";

  /**
   * @remarks What a picture that does not fill the frame rests on. `white`, on a dark theme too,
   * for what was taken on white, as goods are: the picture has no edge then.
   */
  declare ground: "sunken" | "white";
}

/** Registers `<wui-image>`; safe to call more than once. */
export function defineImage(): void {
  define("wui-image", WuiImageElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-image": WuiImageElement;
  }
}
