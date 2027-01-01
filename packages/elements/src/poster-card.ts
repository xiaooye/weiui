// Generated from packages/core/src/blueprint/components/poster-card.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 4682a2ed09559d06
import {
  feedCardStrings,
  listItemStrings,
  nameHueOf,
  readDirection,
  watchStills,
} from "@weiui/core";
import { createFeedCardController } from "@weiui/core/controllers";
import { effects } from "./runtime/effects.js";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { concat, math } from "./runtime/expr.js";
import { hear, ls } from "./runtime/listens.js";
import { binding } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, lit, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-poster-card>` and its parts dispatch. */
export interface WuiPosterCardEventMap extends Omit<HTMLElementEventMap, "select"> {
  /**
   * PosterCard's `select`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  select: CustomEvent<unknown>;
}

/** PosterCard's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "feed-card",
  root: {
    n: "PosterCard",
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
              "wui-list-item",
              "wui-poster-card",
              x.p("href") !== undefined || ls(x, "select") ? "wui-list-item--pressable" : undefined,
              x.p("current") ? "wui-list-item--current" : undefined,
              x.p("read") ? "wui-list-item--read" : undefined,
              x.p("lift") ? "wui-poster-card--lift" : undefined,
              (x.p("titleAt") as unknown) === "on" ? "wui-poster-card--on" : undefined,
              slotted(x, "picture") ? "wui-poster-card--pictured" : undefined,
              slotted(x, "stills") ? "wui-poster-card--stills" : undefined,
              x.p("showAction") ? "wui-poster-card--acting" : undefined,
            ],
            {
              s: {
                "--wui-poster-card-ratio": x.p("ratio"),
                "--wui-poster-card-title-room": x.p("titleRoom"),
                "--wui-poster-card-hue": nameHueOf((x.p("title") ?? "") as never),
              },
            },
          );
        },
        (pl: Place) => {
          if ((x.c.getElement?.() as unknown) === "a") {
            el(
              x,
              pl,
              "3",
              { m: ["a", "link"], sl: ["title"] },
              (node: Element) => {
                w(x, node, x.c.getLinkProps?.(), ["wui-list-item__link", "wui-poster-card__title"]);
              },
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "4",
                  { m: ["span"], sl: ["title"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-lines"], {
                      s: { "--wui-lines": x.p("titleLines") },
                    });
                  },
                  (pl: Place) => {
                    slot(x, pl, "title", (pl: Place) => {
                      text(x, pl, "6", x.p("title"));
                    });
                  },
                );
                if (x.p("read")) {
                  lit(x, pl, "8", " ");
                  el(
                    x,
                    pl,
                    "9",
                    { m: ["span"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-sr-only"]);
                    },
                    (pl: Place) => {
                      text(x, pl, "10", feedCardStrings.read);
                    },
                  );
                } else {
                }
                if (x.p("selected")) {
                  lit(x, pl, "12", " ");
                  el(
                    x,
                    pl,
                    "13",
                    { m: ["span"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-sr-only"]);
                    },
                    (pl: Place) => {
                      text(x, pl, "14", listItemStrings.selected);
                    },
                  );
                } else {
                }
              },
            );
            hide(x, [["button", "link"]]);
          } else {
            if ((x.c.getElement?.() as unknown) === "button") {
              el(
                x,
                pl,
                "16",
                { m: ["button", "link"], sl: ["title"] },
                (node: Element) => {
                  w(x, node, x.c.getLinkProps?.(), [
                    "wui-list-item__link",
                    "wui-poster-card__title",
                  ]);
                },
                (pl: Place) => {
                  el(
                    x,
                    pl,
                    "17",
                    { m: ["span"], sl: ["title"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-lines"], {
                        s: { "--wui-lines": x.p("titleLines") },
                      });
                    },
                    (pl: Place) => {
                      slot(x, pl, "title", (pl: Place) => {
                        text(x, pl, "19", x.p("title"));
                      });
                    },
                  );
                  if (x.p("read")) {
                    lit(x, pl, "21", " ");
                    el(
                      x,
                      pl,
                      "22",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-sr-only"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "23", feedCardStrings.read);
                      },
                    );
                  } else {
                  }
                  if (x.p("selected")) {
                    lit(x, pl, "25", " ");
                    el(
                      x,
                      pl,
                      "26",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-sr-only"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "27", listItemStrings.selected);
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
                "28",
                { m: ["div"], sl: ["title"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-list-item__name", "wui-poster-card__title"]);
                },
                (pl: Place) => {
                  el(
                    x,
                    pl,
                    "29",
                    { m: ["span"], sl: ["title"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-lines"], {
                        s: { "--wui-lines": x.p("titleLines") },
                      });
                    },
                    (pl: Place) => {
                      slot(x, pl, "title", (pl: Place) => {
                        text(x, pl, "31", x.p("title"));
                      });
                    },
                  );
                  if (x.p("read")) {
                    lit(x, pl, "33", " ");
                    el(
                      x,
                      pl,
                      "34",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-sr-only"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "35", feedCardStrings.read);
                      },
                    );
                  } else {
                  }
                  if (x.p("selected")) {
                    lit(x, pl, "37", " ");
                    el(
                      x,
                      pl,
                      "38",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-sr-only"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "39", listItemStrings.selected);
                      },
                    );
                  } else {
                  }
                },
              );
              hide(x, [["button", "link"]]);
            }
            hide(x, [["a", "link"]]);
          }
          el(
            x,
            pl,
            "40",
            { m: ["div"] },
            (node: Element) => {
              w(x, node, undefined, ["wui-poster-card__drawn"], { a: { "aria-hidden": "true" } });
            },
            (pl: Place) => {
              text(x, pl, "41", x.p("title"));
            },
          );
          if (slotted(x, "picture")) {
            el(
              x,
              pl,
              "43",
              { m: ["div"], sl: ["picture"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-poster-card__picture"]);
              },
              (pl: Place) => {
                slot(x, pl, "picture");
              },
            );
          } else {
          }
          if (slotted(x, "stills")) {
            el(
              x,
              pl,
              "46",
              { m: ["div"], sl: ["stills"], r: "stills" },
              (node: Element) => {
                w(x, node, undefined, ["wui-poster-card__stills"], { a: { tabIndex: -1 } });
              },
              (pl: Place) => {
                slot(x, pl, "stills");
              },
            );
          } else {
          }
          if (slotted(x, "badge") || x.p("badge") !== undefined) {
            el(
              x,
              pl,
              "49",
              { m: ["div"], sl: ["badge"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-poster-card__badge"]);
              },
              (pl: Place) => {
                slot(x, pl, "badge", (pl: Place) => {
                  text(x, pl, "51", x.p("badge"));
                });
              },
            );
          } else {
          }
          if (x.p("progress") !== undefined) {
            el(x, pl, "53", { m: ["div"] }, (node: Element) => {
              w(x, node, undefined, ["wui-poster-card__progress"], {
                a: {
                  role: "progressbar",
                  "aria-label": feedCardStrings.progress,
                  "aria-valuenow": math(
                    "round",
                    math("*", math("min", 1, math("max", 0, x.p("progress"))), 100),
                  ),
                },
                s: {
                  "--wui-poster-card-progress": concat(
                    math("*", math("min", 1, math("max", 0, x.p("progress"))), 100),
                    "%",
                  ),
                },
              });
            });
          } else {
          }
          if (slotted(x, "action")) {
            el(
              x,
              pl,
              "55",
              { m: ["div"], sl: ["action"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-poster-card__action"]);
              },
              (pl: Place) => {
                slot(x, pl, "action");
              },
            );
          } else {
          }
          if (slotted(x, "controls")) {
            el(
              x,
              pl,
              "58",
              { m: ["div"], sl: ["controls"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-poster-card__controls"]);
              },
              (pl: Place) => {
                slot(x, pl, "controls");
              },
            );
          } else {
          }
          if (slotted(x, "aside")) {
            el(
              x,
              pl,
              "61",
              { m: ["div"], sl: ["aside"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-poster-card__aside"]);
              },
              (pl: Place) => {
                slot(x, pl, "aside");
              },
            );
          } else {
          }
          if (slotted(x, "default")) {
            el(
              x,
              pl,
              "64",
              { m: ["div"], sl: ["default"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-poster-card__lines"]);
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
          } else {
          }
          if (x.p("description") !== undefined) {
            el(
              x,
              pl,
              "67",
              { m: ["div"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-poster-card__description"]);
              },
              (pl: Place) => {
                text(x, pl, "68", x.p("description"));
              },
            );
          } else {
          }
          if (slotted(x, "trailing")) {
            el(
              x,
              pl,
              "70",
              { m: ["div"], sl: ["trailing"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-poster-card__trailing"]);
              },
              (pl: Place) => {
                slot(x, pl, "trailing");
              },
            );
          } else {
          }
        },
      );
    },
    p: {
      disabled: [1, false],
      href: [2],
      external: [1],
      selected: [1, false],
      current: [1, false],
      title: [2],
      titleLines: [4, 2],
      titleRoom: [4],
      showAction: [1, false],
      read: [1, false],
      lift: [1, false],
      titleAt: [2, "below"],
      description: [2],
      ratio: [6],
      badge: [2],
      progress: [4],
    },
    rf: [
      ["element", 0],
      ["stills", ["div"]],
    ],
    b: [
      [
        effects,
        [
          {
            w: (x: X) => slotted(x, "stills"),
            run: (x: X) => watchStills(x.ref("stills") as never, x.n.o as never),
          },
          { w: (x: X) => x.p("selected"), run: (x: X) => x.c.markSelected?.(x.n.o) },
        ],
      ],
    ],
    sl: {
      title: [
        ["a", "link"],
        ["div", "root", 1],
      ],
      picture: [["div", "root", 1]],
      stills: [["div", "root", 1]],
      badge: [["div", "root", 1]],
      action: [["div", "root", 1]],
      controls: [["div", "root", 1]],
      aside: [["div", "root", 1]],
      default: [["div", "root", 1]],
      trailing: [["div", "root", 1]],
    },
    pe: [
      ["a", "link"],
      ["button", "link"],
    ],
  },
  k: ["link", "root"],
  al: { title: "posterCardTitle" },
  ctl: (x: X) =>
    createFeedCardController({
      disabled: () => x.p("disabled"),
      href: () => x.p("href"),
      external: () => x.p("external"),
      get onSelect() {
        return ls(x, "select") ? (d?: unknown) => x.emit("select", d) : undefined;
      },
      selected: () => x.p("selected"),
      current: () => x.p("current"),
      direction: readDirection,
      locale: () => locale(x.s.h),
      strings: () => feedCardStrings,
    } as never),
  cb: binding,
  h: hear,
};

/**
 * `<wui-poster-card>`: PosterCard, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiPosterCardElement extends WuiElement<WuiPosterCardEventMap> {
  static override readonly family: Family = family;

  /** Out of reach: it cannot be chosen, nor swiped. */
  declare disabled: boolean;

  /** Where it leads: its title is a link, and a press anywhere on the item follows it. */
  declare href: string | undefined;

  /** Whether that leads off the site: it opens in a new tab. */
  declare external: boolean | undefined;

  /** Whether it is the one open beside the list: tinted, and said so to a screen reader. */
  declare selected: boolean;

  /** Whether it is the current one, what plays or runs now: its title takes the accent colour. */
  declare current: boolean;

  /** What it is; the `title` slot can stand in for it. The drawn cover shows it. */
  declare posterCardTitle: string | undefined;

  /** The most lines the title takes. */
  declare titleLines: number;

  /** The lines kept for the title, whether it takes them: covers beside each other end level. */
  declare titleRoom: number | undefined;

  /**
   * Its `action` is always seen, not only under a pointer or with the focus: a touch screen then
   * says what a press on the cover does.
   */
  declare showAction: boolean;

  /** Whether it was opened before: its title is fainter. */
  declare read: boolean;

  /** Its cover rises a little under a pointer. */
  declare lift: boolean;

  /** Where the title stands: below the cover, or on its lower end. */
  declare titleAt: "below" | "on";

  /** One line of small text under the title. */
  declare description: string | undefined;

  /** The shape of the cover, width by height. Default: "2 / 3". */
  declare ratio: string | number | undefined;

  /** A mark at the cover's corner. */
  declare badge: string | undefined;

  /** How far along it is, 0 to 1. */
  declare progress: number | undefined;
}

/** Registers `<wui-poster-card>`; safe to call more than once. */
export function definePosterCard(): void {
  define("wui-poster-card", WuiPosterCardElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-poster-card": WuiPosterCardElement;
  }
}
