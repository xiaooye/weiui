// Generated from packages/core/src/blueprint/components/list-item.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated ea27822d4d79b996
import {
  arriveAt,
  cssLength,
  type ListItemAction,
  type ListItemChoice,
  listItemStrings,
  readDirection,
  spacingInset,
} from "@weiui/core";
import { createListItemController } from "@weiui/core/controllers";
import { ctx } from "./runtime/context.js";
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
import { chevronDownIcon, chevronLeftIcon } from "./runtime/glyphs.js";
import { it } from "./runtime/item.js";
import { hear, ls } from "./runtime/listens.js";
import { binding } from "./runtime/models.js";
import { advance, el, hide, list, lit, make, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-list-item>` and its parts dispatch. */
export interface WuiListItemEventMap extends Omit<HTMLElementEventMap, "select"> {
  /**
   * ListItem's `select`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  select: CustomEvent<unknown>;
  /**
   * ListItem's `checkedChange`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  checkedChange: CustomEvent<unknown>;
  /**
   * ListItem's `choiceChange`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  choiceChange: CustomEvent<unknown>;
}

/** ListItem's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "list-item",
  root: {
    n: "ListItem",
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
              ((x.p("density") ??
                (ctx(x, "wui-list") as unknown as Dyn)?.density ??
                "comfortable") as unknown) === "dense"
                ? "wui-list-item--dense"
                : undefined,
              ((x.p("density") ??
                (ctx(x, "wui-list") as unknown as Dyn)?.density ??
                "comfortable") as unknown) === "relaxed"
                ? "wui-list-item--relaxed"
                : undefined,
              !((x.c.getElement?.() as unknown) === "div") ? "wui-list-item--pressable" : undefined,
              x.c.isSwipeable?.() ? "wui-list-item--swipeable" : undefined,
              slotted(x, "leading") ? "wui-list-item--led" : undefined,
              slotted(x, "description") || x.p("description") !== undefined
                ? "wui-list-item--described"
                : undefined,
              slotted(x, "trailing") && !slotted(x, "meta") ? "wui-list-item--control" : undefined,
              x.p("handle") ? "wui-list-item--handled" : undefined,
              x.p("read") ? "wui-list-item--read" : undefined,
              x.p("current") ? "wui-list-item--current" : undefined,
              x.p("unlined") ? "wui-list-item--unlined" : undefined,
              x.p("metaWidth") !== undefined ? "wui-list-item--meta-width" : undefined,
              x.p("trailingWidth") !== undefined ? "wui-list-item--trailing-width" : undefined,
              x.p("status") === undefined || x.p("status") === null
                ? undefined
                : `wui-list-item--status-${x.p("status")}`,
              (
                {
                  row: "wui-list-item--row",
                  bare: "wui-list-item--bare",
                  cover: "wui-list-item--cover",
                } as Record<string, string>
              )[String(x.p("variant") ?? "row")],
              ({ warning: "wui-list-item--warning" } as Record<string, string>)[
                String(x.p("color") ?? "default")
              ],
            ],
            {
              d: {
                role:
                  ctx(x, "wui-list") !== undefined || ctx(x, "wui-list-group") !== undefined
                    ? "listitem"
                    : undefined,
              },
              s: {
                "--wui-list-item-meta-width": cssLength(x.p("metaWidth") as never),
                "--wui-list-item-trailing-width": cssLength(x.p("trailingWidth") as never),
                padding: spacingInset(x.p("padding") as never),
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
              { m: ["a", "link"], sl: ["title"] },
              (node: Element) => {
                w(x, node, x.c.getLinkProps?.(), ["wui-list-item__link"]);
              },
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "16",
                  { m: ["span"], sl: ["title"] },
                  (node: Element) => {
                    w(
                      x,
                      node,
                      undefined,
                      [
                        "wui-list-item__title",
                        x.p("titleLines") !== undefined ? "wui-lines" : undefined,
                      ],
                      { s: { "--wui-lines": x.p("titleLines") } },
                    );
                  },
                  (pl: Place) => {
                    slot(x, pl, "title", (pl: Place) => {
                      text(x, pl, "18", x.p("title"));
                    });
                  },
                );
                if (x.p("selected")) {
                  lit(x, pl, "20", " ");
                  el(
                    x,
                    pl,
                    "21",
                    { m: ["span"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-sr-only"]);
                    },
                    (pl: Place) => {
                      text(x, pl, "22", listItemStrings.selected);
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
                "24",
                { m: ["button", "link"], sl: ["title"] },
                (node: Element) => {
                  w(x, node, x.c.getLinkProps?.(), ["wui-list-item__link"]);
                },
                (pl: Place) => {
                  el(
                    x,
                    pl,
                    "25",
                    { m: ["span"], sl: ["title"] },
                    (node: Element) => {
                      w(
                        x,
                        node,
                        undefined,
                        [
                          "wui-list-item__title",
                          x.p("titleLines") !== undefined ? "wui-lines" : undefined,
                        ],
                        { s: { "--wui-lines": x.p("titleLines") } },
                      );
                    },
                    (pl: Place) => {
                      slot(x, pl, "title", (pl: Place) => {
                        text(x, pl, "27", x.p("title"));
                      });
                    },
                  );
                  if (x.p("selected")) {
                    lit(x, pl, "29", " ");
                    el(
                      x,
                      pl,
                      "30",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-sr-only"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "31", listItemStrings.selected);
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
                "32",
                { m: ["div"], sl: ["title"] },
                (node: Element) => {
                  w(x, node, undefined, ["wui-list-item__name"]);
                },
                (pl: Place) => {
                  el(
                    x,
                    pl,
                    "33",
                    { m: ["span"], sl: ["title"] },
                    (node: Element) => {
                      w(
                        x,
                        node,
                        undefined,
                        [
                          "wui-list-item__title",
                          x.p("titleLines") !== undefined ? "wui-lines" : undefined,
                        ],
                        { s: { "--wui-lines": x.p("titleLines") } },
                      );
                    },
                    (pl: Place) => {
                      slot(x, pl, "title", (pl: Place) => {
                        text(x, pl, "35", x.p("title"));
                      });
                    },
                  );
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
          if (slotted(x, "description") || x.p("description") !== undefined) {
            el(
              x,
              pl,
              "41",
              { m: ["div"], sl: ["description"] },
              (node: Element) => {
                w(
                  x,
                  node,
                  undefined,
                  [
                    "wui-list-item__description",
                    x.p("descriptionLines") !== undefined ? "wui-lines" : undefined,
                  ],
                  { s: { "--wui-lines": x.p("descriptionLines") } },
                );
              },
              (pl: Place) => {
                slot(x, pl, "description", (pl: Place) => {
                  text(x, pl, "43", x.p("description"));
                });
              },
            );
          } else {
          }
          if (slotted(x, "leading")) {
            el(
              x,
              pl,
              "45",
              { m: ["div"], sl: ["leading"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-list-item__leading"]);
              },
              (pl: Place) => {
                slot(x, pl, "leading");
              },
            );
          } else {
          }
          if (slotted(x, "meta") || x.p("metaWidth") !== undefined) {
            el(
              x,
              pl,
              "48",
              { m: ["div"], sl: ["meta"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-list-item__meta"]);
              },
              (pl: Place) => {
                slot(x, pl, "meta");
              },
            );
          } else {
          }
          if (slotted(x, "trailing") || x.p("trailingWidth") !== undefined) {
            el(
              x,
              pl,
              "51",
              { m: ["div"], sl: ["trailing"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-list-item__trailing"]);
              },
              (pl: Place) => {
                slot(x, pl, "trailing");
              },
            );
          } else {
          }
          if (
            !slotted(x, "trailing") &&
            (x.p("value") !== undefined || x.p("chevron") || x.p("checked") !== undefined)
          ) {
            el(
              x,
              pl,
              "54",
              { m: ["div"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-list-item__trailing", "wui-list-item__setting"]);
              },
              (pl: Place) => {
                if (x.p("value") !== undefined) {
                  el(
                    x,
                    pl,
                    "56",
                    { m: ["span"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-list-item__value"]);
                    },
                    (pl: Place) => {
                      text(x, pl, "57", x.p("value"));
                    },
                  );
                } else {
                }
                if (x.p("checked") !== undefined) {
                  el(x, pl, "59", { m: ["span"] }, (node: Element) => {
                    w(
                      x,
                      node,
                      undefined,
                      [
                        "wui-list-item__switch",
                        x.p("checked") ? "wui-list-item__switch--on" : undefined,
                      ],
                      { a: { "aria-hidden": "true" } },
                    );
                  });
                } else {
                }
                if (x.p("chevron")) {
                  el(
                    x,
                    pl,
                    "61",
                    { m: ["span"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-list-item__chevron"], {
                        a: { "aria-hidden": "true" },
                      });
                    },
                    (pl: Place) => {
                      advance(
                        pl,
                        make(x, pl, "62", () => chevronLeftIcon(x.s.h.ownerDocument)),
                      );
                    },
                  );
                } else {
                }
              },
            );
          } else {
          }
          if (x.p("options") !== undefined && !slotted(x, "trailing")) {
            el(
              x,
              pl,
              "64",
              {
                m: ["div"],
                q: [["fieldset", "choices"], ["button", "choice"], ["label"], ["select", "select"]],
              },
              (node: Element) => {
                w(x, node, undefined, [
                  "wui-list-item__trailing",
                  "wui-list-item__choice",
                  x.c.isChoiceShort?.() && !x.c.isChoiceTiny?.()
                    ? "wui-list-item__choice--short"
                    : undefined,
                  x.c.isChoiceTiny?.() ? "wui-list-item__choice--tiny" : undefined,
                ]);
              },
              (pl: Place) => {
                if (x.c.isChoiceShort?.()) {
                  el(
                    x,
                    pl,
                    "66",
                    { m: ["fieldset", "choices"], q: [["button", "choice"]] },
                    (node: Element) => {
                      w(x, node, x.c.getChoicesProps?.(), ["wui-list-item__choices"]);
                    },
                    (pl: Place) => {
                      el(
                        x,
                        pl,
                        "67",
                        { m: ["legend"] },
                        (node: Element) => {
                          w(x, node, undefined, ["wui-sr-only"]);
                        },
                        (pl: Place) => {
                          text(x, pl, "68", x.p("title"));
                        },
                      );
                      const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                        for (const v of list(of)) {
                          const x1 = x.at(
                            new Map<string, unknown>([...(x.i ?? []), ["option", v]]),
                          );
                          const k1 = JSON.stringify((it(x1, "option") as unknown as Dyn)?.value);
                          el(
                            x1,
                            pl,
                            `${k}.${k1}.70`,
                            { m: ["button", "choice"] },
                            (node: Element) => {
                              w(x1, node, x1.c.getChoiceProps?.(it(x1, "option")), []);
                            },
                            (pl: Place) => {
                              text(
                                x1,
                                pl,
                                `${k}.${k1}.71`,
                                (it(x1, "option") as unknown as Dyn)?.label,
                              );
                            },
                          );
                        }
                      };
                      each1(x, pl, "69", x.p("options"));
                    },
                  );
                } else {
                  hide(x, [
                    ["fieldset", "choices"],
                    ["button", "choice"],
                  ]);
                }
                el(
                  x,
                  pl,
                  "72",
                  { m: ["label"], q: [["select", "select"]] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-list-item__select"]);
                  },
                  (pl: Place) => {
                    el(
                      x,
                      pl,
                      "73",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-sr-only"]);
                      },
                      (pl: Place) => {
                        text(x, pl, "74", x.p("title"));
                      },
                    );
                    el(
                      x,
                      pl,
                      "75",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-list-item__value"], {
                          a: { "aria-hidden": "true" },
                        });
                      },
                      (pl: Place) => {
                        text(x, pl, "76", x.c.getChoiceLabel?.());
                      },
                    );
                    el(
                      x,
                      pl,
                      "77",
                      { m: ["span"] },
                      (node: Element) => {
                        w(x, node, undefined, ["wui-list-item__chevron"], {
                          a: { "aria-hidden": "true" },
                        });
                      },
                      (pl: Place) => {
                        advance(
                          pl,
                          make(x, pl, "78", () => chevronDownIcon(x.s.h.ownerDocument)),
                        );
                      },
                    );
                    el(
                      x,
                      pl,
                      "79",
                      { m: ["select", "select"] },
                      (node: Element) => {
                        w(x, node, x.c.getSelectProps?.(), []);
                      },
                      (pl: Place) => {
                        const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                          for (const v of list(of)) {
                            const x2 = x.at(
                              new Map<string, unknown>([...(x.i ?? []), ["option", v]]),
                            );
                            const k2 = JSON.stringify((it(x2, "option") as unknown as Dyn)?.value);
                            el(
                              x2,
                              pl,
                              `${k}.${k2}.81`,
                              { m: ["option"] },
                              (node: Element) => {
                                w(x2, node, undefined, [], {
                                  a: {
                                    value: (it(x2, "option") as unknown as Dyn)?.value,
                                    disabled: (it(x2, "option") as unknown as Dyn)?.disabled,
                                  },
                                });
                              },
                              (pl: Place) => {
                                text(
                                  x2,
                                  pl,
                                  `${k}.${k2}.82`,
                                  (it(x2, "option") as unknown as Dyn)?.label,
                                );
                              },
                            );
                          }
                        };
                        each2(x, pl, "80", x.p("options"));
                      },
                    );
                  },
                );
              },
            );
          } else {
            hide(x, [
              ["fieldset", "choices"],
              ["button", "choice"],
              ["label"],
              ["select", "select"],
            ]);
          }
          if (x.p("handle")) {
            el(x, pl, "84", { m: ["button", "handle"] }, (node: Element) => {
              w(x, node, x.c.getHandleProps?.(), ["wui-list-item__handle"], {
                a: { "aria-label": listItemStrings.move },
              });
            });
          } else {
            hide(x, [["button", "handle"]]);
          }
          if (slotted(x, "default")) {
            el(
              x,
              pl,
              "86",
              { m: ["div", "content"], sl: ["default"] },
              (node: Element) => {
                w(x, node, x.c.getContentProps?.(), ["wui-list-item__content"]);
              },
              (pl: Place) => {
                slot(x, pl, "default", undefined, 1);
              },
            );
          } else {
            hide(x, [["div", "content"]]);
          }
        },
      );
    },
    p: {
      options: [24],
      choice: [2],
      href: [2],
      external: [1],
      checked: [1],
      disabled: [1, false],
      selected: [1, false],
      current: [1, false],
      expanded: [1],
      swipeStart: [16],
      swipeEnd: [16],
      title: [2],
      description: [2],
      value: [2],
      handle: [1, false],
      arrived: [1, false],
      chevron: [1, false],
      titleLines: [4],
      descriptionLines: [4],
      padding: [4],
      read: [1, false],
      unlined: [1, false],
      density: [2],
      status: [2],
      metaWidth: [6],
      trailingWidth: [6],
      variant: [2, "row"],
      color: [2, "default"],
    },
    rf: [["element", 0]],
    b: [
      [
        effects,
        [
          {
            w: (x: X) => x.p("arrived"),
            run: (x: X) => arriveAt(x.n.o as never, "center" as never),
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
      description: [["div", "root", 1]],
      leading: [["div", "root", 1]],
      meta: [["div", "root", 1]],
      trailing: [["div", "root", 1]],
      default: [
        ["div", "content"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["div", "action"],
      ["div", "action"],
      ["a", "link"],
      ["button", "link"],
      ["fieldset", "choices"],
      ["button", "choice"],
      ["label"],
      ["select", "select"],
      ["button", "handle"],
      ["div", "content"],
    ],
  },
  k: ["action", "choice", "choices", "content", "handle", "link", "root", "select"],
  al: { title: "listItemTitle" },
  ctl: (x: X) =>
    createListItemController({
      options: () => x.p("options"),
      choice: () => x.p("choice"),
      onChoiceChange: (d?: unknown) => x.emit("choiceChange", d),
      href: () => x.p("href"),
      external: () => x.p("external"),
      get onSelect() {
        return ls(x, "select") ? (d?: unknown) => x.emit("select", d) : undefined;
      },
      checked: () => x.p("checked"),
      onCheckedChange: (d?: unknown) => x.emit("checkedChange", d),
      disabled: () => x.p("disabled"),
      selected: () => x.p("selected"),
      current: () => x.p("current"),
      expanded: () => x.p("expanded"),
      swipeStart: () => x.p("swipeStart"),
      swipeEnd: () => x.p("swipeEnd"),
      direction: readDirection,
    } as never),
  cb: binding,
  h: hear,
};

/**
 * `<wui-list-item>`: ListItem, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiListItemElement extends WuiElement<WuiListItemEventMap> {
  static override readonly family: Family = family;

  /**
   * The values the setting it stands for may have, one of which is its `choice`: side by side at
   * its end where they are few and short and there is room, else in a menu the whole item opens.
   */
  declare options: readonly ListItemChoice[] | undefined;

  /** Which of `options` it has now. */
  declare choice: string | undefined;

  /** Where it leads: its title is a link, and a press anywhere on the item follows it. */
  declare href: string | undefined;

  /** Whether that leads off the site: it opens in a new tab. */
  declare external: boolean | undefined;

  /**
   * Whether the setting it stands for is on: the item is a switch then, and a press anywhere on
   * it asks for the other state. Not with `href`.
   */
  declare checked: boolean | undefined;

  /** Out of reach: it cannot be chosen, nor swiped. */
  declare disabled: boolean;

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

  /** What the item is; the `title` slot can stand in for it. */
  declare listItemTitle: string | undefined;

  /** Smaller text under the title; the `description` slot can stand in for it. */
  declare description: string | undefined;

  /**
   * What the setting it stands for is now, in faint text at its end. The `trailing` slot stands
   * in for it, for `checked` and for `chevron`.
   */
  declare value: string | undefined;

  /**
   * A handle at its end that moves it, in a List with `onReorder`: held by a finger or a mouse,
   * or with the arrow keys on it.
   */
  declare handle: boolean;

  /**
   * The reader came for it, from a link or a search: it is scrolled into view and marked for a
   * moment, each time this turns true.
   */
  declare arrived: boolean;

  /** The sign at its end that a press goes on from here: to a page, a choice. */
  declare chevron: boolean;

  /** The most lines the title takes, the rest cut with an ellipsis. */
  declare titleLines: number | undefined;

  /** The most lines the description takes, the rest cut with an ellipsis. */
  declare descriptionLines: number | undefined;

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

  /** A row without the thin line over it, where a picture at its start keeps the rows apart. */
  declare unlined: boolean;

  /**
   * The room a row takes, over its List's. Default: the List's. A `dense` cover is a low one: its
   * words stand near its lower edge.
   */
  declare density: "dense" | "comfortable" | "relaxed" | undefined;

  /** A dot before its description, in the color of how the thing it stands for is. */
  declare status: "success" | "warning" | "neutral" | undefined;

  /**
   * The width kept for `meta`, whether it has any: for rows that share no List, a virtual list's.
   * A number is pixels.
   */
  declare metaWidth: string | number | undefined;

  /**
   * The width kept for `trailing`, whether it has any: for rows that share no List, a virtual
   * list's. A number is pixels.
   */
  declare trailingWidth: string | number | undefined;

  /**
   * @remarks `row` is inset from its edges and has a thin line over it. `bare` draws nothing: a
   * picture on top, the title under it, `meta` and `trailing` on the last line; it is there for
   * the press, the tint and the swipes. `cover` is its `leading`, a picture, with its words on
   * it.
   */
  declare variant: "row" | "bare" | "cover";

  /** @remarks `warning` gives its title the colour of something that needs a look. */
  declare color: "default" | "warning";
}

/** Registers `<wui-list-item>`; safe to call more than once. */
export function defineListItem(): void {
  define("wui-list-item", WuiListItemElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-list-item": WuiListItemElement;
  }
}
