// Generated from packages/core/src/blueprint/components/hero-card.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 8cf58ea696f0c886
import { cssLength, feedCardStrings, semanticPart } from "@weiui/core";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { concat, math } from "./runtime/expr.js";
import { el, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-hero-card>` and its parts dispatch. */
export interface WuiHeroCardEventMap extends HTMLElementEventMap {}

/** HeroCard's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "hero-card",
  root: {
    n: "HeroCard",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["section", undefined, 1] },
        (node: Element) => {
          w(
            x,
            node,
            { attributes: semanticPart("hero-card", "root", {} as never) },
            [
              "wui-hero-card",
              slotted(x, "picture") || x.p("tint") !== undefined ? "dark" : undefined,
              slotted(x, "picture") ? "wui-hero-card--pictured" : undefined,
              slotted(x, "picture") && x.p("soft") ? "wui-hero-card--soft" : undefined,
              slotted(x, "leading") ? "wui-hero-card--led" : undefined,
              slotted(x, "end") ? "wui-hero-card--ended" : undefined,
              !(slotted(x, "picture") || x.p("tint") !== undefined)
                ? "wui-hero-card--plain"
                : undefined,
              x.p("size") === undefined || x.p("size") === null
                ? undefined
                : `wui-hero-card--${x.p("size")}`,
            ],
            {
              s: {
                "--wui-hero-card-tint": x.p("tint"),
                "--wui-hero-card-leading": cssLength(x.p("leadingWidth") as never),
              },
            },
          );
        },
        (pl: Place) => {
          if (slotted(x, "picture")) {
            el(
              x,
              pl,
              "3",
              { m: ["div"], sl: ["picture"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-hero-card__picture"]);
              },
              (pl: Place) => {
                slot(x, pl, "picture");
              },
            );
          } else {
          }
          if (slotted(x, "corner")) {
            el(
              x,
              pl,
              "6",
              { m: ["div"], sl: ["corner"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-hero-card__corner"]);
              },
              (pl: Place) => {
                slot(x, pl, "corner");
              },
            );
          } else {
          }
          if (slotted(x, "leading")) {
            el(
              x,
              pl,
              "9",
              { m: ["div"], sl: ["leading"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-hero-card__leading"]);
              },
              (pl: Place) => {
                slot(x, pl, "leading");
              },
            );
          } else {
          }
          if (slotted(x, "end")) {
            el(
              x,
              pl,
              "12",
              { m: ["div"], sl: ["end"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-hero-card__end"]);
              },
              (pl: Place) => {
                slot(x, pl, "end");
              },
            );
          } else {
          }
          if (slotted(x, "eyebrow") || x.p("eyebrow") !== undefined) {
            el(
              x,
              pl,
              "15",
              { m: ["div"], sl: ["eyebrow"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-hero-card__eyebrow"]);
              },
              (pl: Place) => {
                slot(x, pl, "eyebrow", (pl: Place) => {
                  text(x, pl, "17", x.p("eyebrow"));
                });
              },
            );
          } else {
          }
          el(
            x,
            pl,
            "18",
            { t: (x: X) => `h${x.p("headingLevel") ?? ""}`, m: ["h{headingLevel}"], sl: ["title"] },
            (node: Element) => {
              w(x, node, undefined, [
                "wui-hero-card__title",
                slotted(x, "logo") ? "wui-sr-only" : undefined,
              ]);
            },
            (pl: Place) => {
              slot(x, pl, "title", (pl: Place) => {
                text(x, pl, "20", x.p("title"));
              });
            },
          );
          if (slotted(x, "logo")) {
            el(
              x,
              pl,
              "22",
              { m: ["div"], sl: ["logo"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-hero-card__logo"]);
              },
              (pl: Place) => {
                slot(x, pl, "logo");
              },
            );
          } else {
          }
          if (slotted(x, "description") || x.p("description") !== undefined) {
            el(
              x,
              pl,
              "25",
              { m: ["div"], sl: ["description"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-hero-card__description"]);
              },
              (pl: Place) => {
                slot(x, pl, "description", (pl: Place) => {
                  text(x, pl, "27", x.p("description"));
                });
              },
            );
          } else {
          }
          if (x.p("progress") !== undefined) {
            el(
              x,
              pl,
              "29",
              { m: ["div"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-hero-card__progress"], {
                  a: {
                    role: "progressbar",
                    "aria-label": feedCardStrings.progress,
                    "aria-valuenow": math(
                      "round",
                      math("*", math("min", 1, math("max", 0, x.p("progress"))), 100),
                    ),
                    "aria-valuetext": x.p("progressLabel"),
                  },
                  s: {
                    "--wui-hero-card-progress": concat(
                      math("*", math("min", 1, math("max", 0, x.p("progress"))), 100),
                      "%",
                    ),
                  },
                });
              },
              (pl: Place) => {
                text(x, pl, "30", x.p("progressLabel"));
              },
            );
          } else {
          }
          if (slotted(x, "actions")) {
            el(
              x,
              pl,
              "32",
              { m: ["div"], sl: ["actions"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-hero-card__actions"]);
              },
              (pl: Place) => {
                slot(x, pl, "actions");
              },
            );
          } else {
          }
          if (slotted(x, "default")) {
            el(
              x,
              pl,
              "35",
              { m: ["div"], sl: ["default"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-hero-card__content"]);
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
          } else {
          }
        },
      );
    },
    p: {
      title: [2],
      headingLevel: [4, 2],
      eyebrow: [2],
      description: [2],
      progress: [4],
      progressLabel: [2],
      size: [2, "lg"],
      leadingWidth: [6],
      soft: [1, false],
      tint: [2],
    },
    sl: {
      picture: [["section", undefined, 1]],
      corner: [["section", undefined, 1]],
      leading: [["section", undefined, 1]],
      end: [["section", undefined, 1]],
      eyebrow: [["section", undefined, 1]],
      title: [["section", undefined, 1]],
      logo: [["section", undefined, 1]],
      description: [["section", undefined, 1]],
      actions: [["section", undefined, 1]],
      default: [["section", undefined, 1]],
    },
  },
  k: [],
  al: { title: "heroCardTitle" },
};

/**
 * `<wui-hero-card>`: HeroCard, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiHeroCardElement extends WuiElement<WuiHeroCardEventMap> {
  static override readonly family: Family = family;

  /** Its heading; the `title` slot can stand in for it. */
  declare heroCardTitle: string | undefined;

  /** The heading's level in the page's outline. */
  declare headingLevel: 1 | 2 | 3 | 4 | 5 | 6;

  /** A few words over the title: what kind it is. */
  declare eyebrow: string | undefined;

  /** The words under the title, three lines of them. */
  declare description: string | undefined;

  /** How far along it is, 0 to 1. */
  declare progress: number | undefined;

  /** How far along it is in words ("12 minutes left"), read and shown. */
  declare progressLabel: string | undefined;

  /**
   * `lg` keeps a height of its own for its picture, by the window's. `md` is as tall as its
   * words, with `leading` beside them in a narrow card too.
   */
  declare size: "md" | "lg";

  /** How wide `leading` is; a number is pixels. Default: by the card's width. */
  declare leadingWidth: string | number | undefined;

  /**
   * Its picture is a ground of colour and no more: blurred, for a cover shown whole in `leading`.
   */
  declare soft: boolean;

  /** Without a picture: the color of its ground. */
  declare tint: string | undefined;
}

/** Registers `<wui-hero-card>`; safe to call more than once. */
export function defineHeroCard(): void {
  define("wui-hero-card", WuiHeroCardElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-hero-card": WuiHeroCardElement;
  }
}
