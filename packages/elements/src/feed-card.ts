// Generated from packages/core/src/blueprint/components/feed-card.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 46b512dbe0574079
import {
  cssLength,
  feedCardStrings,
  type ListItemAction,
  readDirection,
  spacingInset,
} from "@weiui/core";
import { createFeedCardController } from "@weiui/core/controllers";
import { effects } from "./runtime/effects.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { concat, math } from "./runtime/expr.js";
import { hear, ls } from "./runtime/listens.js";
import { binding, ch, ov } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, lit, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-feed-card>` and its parts dispatch. */
export interface WuiFeedCardEventMap extends Omit<HTMLElementEventMap, "select"> {
  /** The textOpen a user asked for. Cancelable: preventing it keeps the textOpen as it was. */
  "text-open-change": CustomEvent<boolean>;
  /**
   * FeedCard's `select`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  select: CustomEvent<unknown>;
}

/** FeedCard's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "feed-card",
  root: {
    n: "FeedCard",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["article", "root", 1] },
        (node: Element) => {
          w(
            x,
            node,
            x.c.getRootProps?.(),
            [
              "wui-list-item",
              "wui-feed-card",
              !((x.c.getElement?.() as unknown) === "div") ? "wui-list-item--pressable" : undefined,
              x.c.isSwipeable?.() ? "wui-list-item--swipeable" : undefined,
              x.p("read") ? "wui-list-item--read" : undefined,
              x.p("current") ? "wui-list-item--current" : undefined,
              slotted(x, "avatar") ? "wui-feed-card--faced" : undefined,
              slotted(x, "media") ? "wui-feed-card--pictured" : undefined,
              x.p("tint") !== undefined ? "wui-feed-card--tinted" : undefined,
              slotted(x, "cover") ? "wui-feed-card--covered" : undefined,
              slotted(x, "media") && x.p("flushMedia") ? "wui-feed-card--flush" : undefined,
              x.p("plain") ? "wui-feed-card--plain" : undefined,
              (
                {
                  row: "wui-feed-card--row",
                  tile: "wui-feed-card--tile",
                  full: "wui-feed-card--full",
                } as Record<string, string>
              )[String(x.p("density") ?? "tile")],
            ],
            {
              d: { role: "article" },
              s: {
                "--wui-feed-card-ratio": x.p("mediaRatio"),
                "--wui-feed-card-media": cssLength(x.p("mediaWidth") as never),
                "--wui-feed-card-title-room": x.p("titleRoom"),
                "--wui-feed-card-tint": x.p("tint"),
                "--wui-feed-card-pad": spacingInset(x.p("padding") as never),
              },
            },
          );
        },
        (pl: Place) => {
          if (x.c.getAction?.("start") !== undefined) {
            el(
              x,
              pl,
              "3",
              { m: ["div", "action"] },
              (node: Element) => {
                w(x, node, x.c.getActionProps?.("start"), ["wui-list-item__action"]);
              },
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "4",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-list-item__action-label"]);
                  },
                  (pl: Place) => {
                    if ((x.c.getAction?.("start") as unknown as Dyn)?.icon !== undefined) {
                      text(x, pl, "6", (x.c.getAction?.("start") as unknown as Dyn)?.icon);
                    } else {
                    }
                    text(x, pl, "7", (x.c.getAction?.("start") as unknown as Dyn)?.label);
                  },
                );
              },
            );
          } else {
            hide(x, [["div", "action"]]);
          }
          if (x.c.getAction?.("end") !== undefined) {
            el(
              x,
              pl,
              "9",
              { m: ["div", "action"] },
              (node: Element) => {
                w(x, node, x.c.getActionProps?.("end"), ["wui-list-item__action"]);
              },
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "10",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-list-item__action-label"]);
                  },
                  (pl: Place) => {
                    if ((x.c.getAction?.("end") as unknown as Dyn)?.icon !== undefined) {
                      text(x, pl, "12", (x.c.getAction?.("end") as unknown as Dyn)?.icon);
                    } else {
                    }
                    text(x, pl, "13", (x.c.getAction?.("end") as unknown as Dyn)?.label);
                  },
                );
              },
            );
          } else {
            hide(x, [["div", "action"]]);
          }
          if ((x.c.getElement?.() as unknown) === "a") {
            el(
              x,
              pl,
              "15",
              { m: ["a", "link"], q: [["span", "title"]], sl: ["title"] },
              (node: Element) => {
                w(x, node, x.c.getLinkProps?.(), ["wui-list-item__link", "wui-feed-card__title"]);
              },
              (pl: Place) => {
                if (slotted(x, "title") || x.p("title") !== undefined) {
                  el(
                    x,
                    pl,
                    "17",
                    { m: ["span", "title"], sl: ["title"] },
                    (node: Element) => {
                      w(
                        x,
                        node,
                        x.c.getTitleProps?.(x.p("headingLevel")),
                        [
                          "wui-feed-card__words",
                          x.p("titleLines") !== undefined ? "wui-lines" : undefined,
                        ],
                        { s: { "--wui-lines": x.p("titleLines") } },
                      );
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
                } else {
                  el(
                    x,
                    pl,
                    "24",
                    { m: ["span"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-sr-only"]);
                    },
                    (pl: Place) => {
                      text(x, pl, "25", feedCardStrings.open);
                    },
                  );
                  hide(x, [["span", "title"]]);
                }
              },
            );
            hide(x, [
              ["button", "link"],
              ["span", "title"],
              ["span", "title"],
            ]);
          } else {
            if ((x.c.getElement?.() as unknown) === "button") {
              el(
                x,
                pl,
                "27",
                { m: ["button", "link"], q: [["span", "title"]], sl: ["title"] },
                (node: Element) => {
                  w(x, node, x.c.getLinkProps?.(), ["wui-list-item__link", "wui-feed-card__title"]);
                },
                (pl: Place) => {
                  if (slotted(x, "title") || x.p("title") !== undefined) {
                    el(
                      x,
                      pl,
                      "29",
                      { m: ["span", "title"], sl: ["title"] },
                      (node: Element) => {
                        w(
                          x,
                          node,
                          x.c.getTitleProps?.(x.p("headingLevel")),
                          [
                            "wui-feed-card__words",
                            x.p("titleLines") !== undefined ? "wui-lines" : undefined,
                          ],
                          { s: { "--wui-lines": x.p("titleLines") } },
                        );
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
                  } else {
                    el(
                      x,
                      pl,
                      "36",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-sr-only"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "37", feedCardStrings.open);
                      },
                    );
                    hide(x, [["span", "title"]]);
                  }
                },
              );
              hide(x, [["span", "title"]]);
            } else {
              if (slotted(x, "title") || x.p("title") !== undefined) {
                el(
                  x,
                  pl,
                  "39",
                  { m: ["div"], q: [["span", "title"]], sl: ["title"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-list-item__name", "wui-feed-card__title"]);
                  },
                  (pl: Place) => {
                    el(
                      x,
                      pl,
                      "40",
                      { m: ["span", "title"], sl: ["title"] },
                      (node: Element) => {
                        w(
                          x,
                          node,
                          x.c.getTitleProps?.(x.p("headingLevel")),
                          [
                            "wui-feed-card__words",
                            x.p("titleLines") !== undefined ? "wui-lines" : undefined,
                          ],
                          { s: { "--wui-lines": x.p("titleLines") } },
                        );
                      },
                      (pl: Place) => {
                        slot(x, pl, "title", (pl: Place) => {
                          text(x, pl, "42", x.p("title"));
                        });
                      },
                    );
                    if (x.p("read")) {
                      lit(x, pl, "44", " ");
                      el(
                        x,
                        pl,
                        "45",
                        { m: ["span"] },
                        (node: Element) => {
                          w(x, node, undefined, ["wui-sr-only"]);
                        },
                        (pl: Place) => {
                          text(x, pl, "46", feedCardStrings.read);
                        },
                      );
                    } else {
                    }
                  },
                );
              } else {
                hide(x, [["span", "title"]]);
              }
              hide(x, [
                ["button", "link"],
                ["span", "title"],
              ]);
            }
            hide(x, [
              ["a", "link"],
              ["span", "title"],
            ]);
          }
          if (slotted(x, "avatar")) {
            el(
              x,
              pl,
              "48",
              { m: ["div"], sl: ["avatar"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-feed-card__avatar"]);
              },
              (pl: Place) => {
                slot(x, pl, "avatar");
              },
            );
          } else {
          }
          if (
            slotted(x, "byline") ||
            x.p("author") !== undefined ||
            x.p("source") !== undefined ||
            x.p("time") !== undefined
          ) {
            el(
              x,
              pl,
              "51",
              { m: ["div"], sl: ["byline"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-feed-card__byline"]);
              },
              (pl: Place) => {
                slot(x, pl, "byline", (pl: Place) => {
                  if (x.p("author") !== undefined) {
                    el(
                      x,
                      pl,
                      "54",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-feed-card__author"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "55", x.p("author"));
                      },
                    );
                  } else {
                  }
                  if (x.p("source") !== undefined) {
                    el(
                      x,
                      pl,
                      "57",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-feed-card__source"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "58", x.p("source"));
                      },
                    );
                  } else {
                  }
                  if (x.p("time") !== undefined) {
                    el(
                      x,
                      pl,
                      "60",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-feed-card__time"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "61", x.p("time"));
                      },
                    );
                  } else {
                  }
                });
              },
            );
          } else {
          }
          if (slotted(x, "text") || x.p("text") !== undefined) {
            el(
              x,
              pl,
              "63",
              { m: ["div"], sl: ["text"], r: "text" },
              (node: Element) => {
                w(
                  x,
                  node,
                  undefined,
                  [
                    "wui-feed-card__text",
                    x.p("textLines") !== undefined && !x.c.isTextOpen?.() ? "wui-lines" : undefined,
                    x.c.hasFold?.() && !x.c.isTextOpen?.() ? "wui-feed-card__text--cut" : undefined,
                  ],
                  { s: { "--wui-lines": x.p("textLines") } },
                );
              },
              (pl: Place) => {
                slot(x, pl, "text", (pl: Place) => {
                  text(x, pl, "65", x.p("text"));
                });
              },
            );
          } else {
          }
          if (x.p("textLines") !== undefined && x.c.hasFold?.()) {
            el(
              x,
              pl,
              "67",
              { m: ["button", "more"] },
              (node: Element) => {
                w(x, node, x.c.getMoreProps?.(), [
                  "wui-feed-card__more",
                  x.c.isTextOpen?.() ? "wui-feed-card__more--open" : undefined,
                ]);
              },
              (pl: Place) => {
                text(x, pl, "68", x.c.getMoreLabel?.());
              },
            );
          } else {
            hide(x, [["button", "more"]]);
          }
          if (slotted(x, "media")) {
            el(
              x,
              pl,
              "70",
              { m: ["div"], sl: ["media"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-feed-card__media"]);
              },
              (pl: Place) => {
                slot(x, pl, "media");
              },
            );
          } else {
          }
          if (slotted(x, "media") && x.p("mediaLabel") !== undefined) {
            el(
              x,
              pl,
              "73",
              { m: ["span"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-feed-card__label"]);
              },
              (pl: Place) => {
                text(x, pl, "74", x.p("mediaLabel"));
              },
            );
          } else {
          }
          if (slotted(x, "media") && x.p("progress") !== undefined) {
            el(x, pl, "76", { m: ["div"] }, (node: Element) => {
              w(x, node, undefined, ["wui-feed-card__progress"], {
                a: {
                  role: "progressbar",
                  "aria-label": feedCardStrings.progress,
                  "aria-valuenow": math(
                    "round",
                    math("*", math("min", 1, math("max", 0, x.p("progress"))), 100),
                  ),
                },
                s: {
                  "--wui-feed-card-progress": concat(
                    math("*", math("min", 1, math("max", 0, x.p("progress"))), 100),
                    "%",
                  ),
                },
              });
            });
          } else {
          }
          if (slotted(x, "facts") || x.p("facts") !== undefined) {
            el(
              x,
              pl,
              "78",
              { m: ["div"], sl: ["facts"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-feed-card__facts"]);
              },
              (pl: Place) => {
                slot(x, pl, "facts", (pl: Place) => {
                  text(x, pl, "80", x.p("facts"));
                });
              },
            );
          } else {
          }
          if (slotted(x, "actions")) {
            el(
              x,
              pl,
              "82",
              { m: ["div"], sl: ["actions"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-feed-card__actions"]);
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
              "85",
              { m: ["div"], sl: ["default"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-feed-card__content"]);
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
          } else {
          }
          if (slotted(x, "cover")) {
            el(
              x,
              pl,
              "88",
              { m: ["div"], sl: ["cover"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-feed-card__cover"]);
              },
              (pl: Place) => {
                slot(x, pl, "cover");
              },
            );
          } else {
          }
        },
      );
    },
    p: {
      defaultTextOpen: [1, false, undefined, "textOpen"],
      disabled: [1, false],
      href: [2],
      external: [1],
      selected: [1, false],
      current: [1, false],
      expanded: [1],
      swipeStart: [16],
      swipeEnd: [16],
      title: [2, undefined, ["span", "title"]],
      titleLines: [4],
      titleRoom: [4],
      headingLevel: [4],
      plain: [1, false],
      author: [2],
      source: [2],
      time: [2],
      text: [2],
      textLines: [4],
      mediaRatio: [6],
      mediaWidth: [6],
      flushMedia: [1, false],
      mediaLabel: [2],
      progress: [4],
      facts: [2],
      padding: [4],
      read: [1, false],
      tint: [2],
      density: [2, "tile"],
    },
    rf: [
      ["element", 0],
      ["text", ["div"]],
    ],
    b: [
      [
        effects,
        [
          { w: (x: X) => x.p("selected"), run: (x: X) => x.c.markSelected?.(x.n.o) },
          {
            w: (x: X) =>
              x.p("textLines") !== undefined && (slotted(x, "text") || x.p("text") !== undefined),
            run: (x: X) => x.c.observeText?.(x.ref("text")),
          },
        ],
      ],
    ],
    sl: {
      title: [
        ["span", "title"],
        ["a", "link"],
        ["article", "root", 1],
      ],
      avatar: [["article", "root", 1]],
      byline: [["article", "root", 1]],
      text: [["article", "root", 1]],
      media: [["article", "root", 1]],
      facts: [["article", "root", 1]],
      actions: [["article", "root", 1]],
      default: [["article", "root", 1]],
      cover: [["article", "root", 1]],
    },
    pe: [
      ["div", "action"],
      ["div", "action"],
      ["a", "link"],
      ["span", "title"],
      ["button", "link"],
      ["span", "title"],
      ["span", "title"],
      ["button", "more"],
    ],
  },
  k: ["action", "link", "more", "root", "title"],
  al: { title: "feedCardTitle" },
  models: { textOpen: [1, "text-open-change", (x: X) => x.c.isTextOpen?.(), "defaultTextOpen"] },
  ctl: (x: X) =>
    createFeedCardController({
      textOpen: () => ov(x.s, "textOpen"),
      defaultTextOpen: x.p("defaultTextOpen"),
      onTextOpenChange: (v: unknown) => ch(x.s, undefined, "textOpen", v),
      disabled: () => x.p("disabled"),
      href: () => x.p("href"),
      external: () => x.p("external"),
      get onSelect() {
        return ls(x, "select") ? (d?: unknown) => x.emit("select", d) : undefined;
      },
      selected: () => x.p("selected"),
      current: () => x.p("current"),
      expanded: () => x.p("expanded"),
      swipeStart: () => x.p("swipeStart"),
      swipeEnd: () => x.p("swipeEnd"),
      direction: readDirection,
      locale: () => locale(x.s.h),
      strings: () => feedCardStrings,
    } as never),
  cb: binding,
  h: hear,
};

/**
 * `<wui-feed-card>`: FeedCard, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiFeedCardElement extends WuiElement<WuiFeedCardEventMap> {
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

  /**
   * Whether what a press on it opens below it is open now: said to a screen reader on its title.
   * Left out, it opens nothing there.
   */
  declare expanded: boolean | undefined;

  /** What swiping it towards the end of the line does, by finger or pen. */
  declare swipeStart: ListItemAction<string> | undefined;

  /** What swiping it towards the start of the line does, by finger or pen. */
  declare swipeEnd: ListItemAction<string> | undefined;

  /** What the entry is; the `title` slot can stand in for it. */
  declare feedCardTitle: string | undefined;

  /** The most lines the title takes. */
  declare titleLines: number | undefined;

  /** The lines kept for the title, whether it takes them: cards beside each other end level. */
  declare titleRoom: number | undefined;

  /** Has the title be a heading of this level: an entry that is open. */
  declare headingLevel: 1 | 2 | 3 | 4 | 5 | 6 | undefined;

  /**
   * Without a surface and its padding, for a `tile` or a `full` one on a paper that is there
   * already.
   */
  declare plain: boolean;

  /** Who wrote it. */
  declare author: string | undefined;

  /** Where it is from, after the author. */
  declare source: string | undefined;

  /** When it was written, in words. */
  declare time: string | undefined;

  /** How it begins; the `text` slot can stand in for it. */
  declare text: string | undefined;

  /**
   * The lines the text is folded to. A longer one gets a button that shows all of it, on the last
   * of these lines, so that nothing moves when it comes.
   */
  declare textLines: number | undefined;

  /**
   * The shape kept for the `media`, width by height ("4 / 3", 1.5): its place is there before a
   * picture is. Default: 3 / 2.
   */
  declare mediaRatio: string | number | undefined;

  /**
   * How wide the media of a `row` is; a number is pixels. Default: 72 to 96 pixels, by the room.
   */
  declare mediaWidth: string | number | undefined;

  /** The media of a `tile` reaches the card's edges. */
  declare flushMedia: boolean;

  /** Small text on the media: how long a clip is, "+6" for more pictures. */
  declare mediaLabel: string | undefined;

  /** How far the reader came with it, 0 to 1: a line under the media. */
  declare progress: number | undefined;

  /** Small text at its foot; the `facts` slot can stand in for it. */
  declare facts: string | undefined;

  /**
   * The room between its edges and what it holds, on every side: a step of the spacing scale
   * (`--wui-spacing-<step>`). Unset: its own.
   */
  declare padding:
    | 0
    | 0.5
    | 1
    | 1.5
    | 2
    | 2.5
    | 3
    | 3.5
    | 4
    | 5
    | 6
    | 8
    | 10
    | 12
    | 16
    | 20
    | 24
    | undefined;

  /** Whether it was opened before: its title is fainter. */
  declare read: boolean;

  /** A color that shines over it from its corner: its site's. */
  declare tint: string | undefined;

  /**
   * @remarks `row`: a dense line of a list, its picture small at the end and its buttons on the
   * last line beside it. `tile`: a card of a wall, its picture over the words. `full`: one below
   * the other at reading width, large, its picture whole.
   */
  declare density: "row" | "tile" | "full";

  /**
   * The textOpen now: setting it changes it without an event. Its attribute `text-open` is where
   * it starts (whether all of the text shows at first).
   */
  declare textOpen: boolean;
}

/** Registers `<wui-feed-card>`; safe to call more than once. */
export function defineFeedCard(): void {
  define("wui-feed-card", WuiFeedCardElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-feed-card": WuiFeedCardElement;
  }
}
