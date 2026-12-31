// Generated from packages/core/src/blueprint/components/comment-thread.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 87fd5fb7496db50a
import {
  type CommentThreadController,
  commentThreadStrings,
  readDirection,
  type ThreadComment,
  type ThreadRow,
  type ThreadSort,
} from "@weiui/core";
import { createCommentThreadController } from "@weiui/core/controllers";
import { ctx } from "./runtime/context.js";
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
import { binding, ch, ov } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, list, slotted, text } from "./runtime/render.js";

/** The events `<wui-comment-thread>` and its parts dispatch. */
export interface WuiCommentThreadEventMap extends HTMLElementEventMap {
  /** The folds a user asked for. Cancelable: preventing it keeps the folds as it was. */
  "folds-change": CustomEvent<Readonly<Record<string, boolean>>>;
  /** The sort a user asked for. Cancelable: preventing it keeps the sort as it was. */
  "sort-change": CustomEvent<string>;
  /**
   * `onLoadMore` as an event, for a page that sets no property: dispatched on its element each
   * time CommentThread hands a id over, before the `onLoadMore` set (if any) is called, with the
   * id as the detail; it bubbles.
   */
  "load-more": CustomEvent<{ id: string }>;
  /**
   * CommentThread's `reachEnd`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  reachEnd: CustomEvent<unknown>;
}

/** CommentThread's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "comment-thread",
  root: {
    n: "CommentThread",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["section", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-comment-thread"]);
        },
        (pl: Place) => {
          if (!x.p("hideHeader")) {
            el(
              x,
              pl,
              "3",
              {
                m: ["div"],
                q: [
                  ["div", "sorts"],
                  ["button", "sort"],
                ],
              },
              (node: Element) => {
                w(x, node, undefined, ["wui-comment-thread__header"]);
              },
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "4",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-comment-thread__count"]);
                  },
                  (pl: Place) => {
                    text(x, pl, "5", x.c.getCountText?.());
                  },
                );
                if ((x.c.getSorts?.() as unknown as Dyn)?.["0"] !== undefined) {
                  el(
                    x,
                    pl,
                    "7",
                    { m: ["div", "sorts"], q: [["button", "sort"]] },
                    (node: Element) => {
                      w(x, node, x.c.getSortsProps?.(), ["wui-comment-thread__sorts"]);
                    },
                    (pl: Place) => {
                      const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                        for (const v of list(of)) {
                          const x1 = x.at(
                            new Map<string, unknown>([...(x.i ?? []), ["choice", v]]),
                          );
                          const k1 = JSON.stringify((it(x1, "choice") as unknown as Dyn)?.value);
                          el(
                            x1,
                            pl,
                            `${k}.${k1}.9`,
                            { m: ["button", "sort"] },
                            (node: Element) => {
                              w(x1, node, x1.c.getSortProps?.(it(x1, "choice")), [
                                "wui-comment-thread__sort",
                              ]);
                            },
                            (pl: Place) => {
                              text(
                                x1,
                                pl,
                                `${k}.${k1}.10`,
                                (it(x1, "choice") as unknown as Dyn)?.label,
                              );
                            },
                          );
                        }
                      };
                      each1(x, pl, "8", x.c.getSorts?.());
                    },
                  );
                } else {
                  hide(x, [
                    ["div", "sorts"],
                    ["button", "sort"],
                  ]);
                }
              },
            );
          } else {
            hide(x, [
              ["div", "sorts"],
              ["button", "sort"],
            ]);
          }
          el(
            x,
            pl,
            "11",
            { m: ["div", "list"], g: 1, r: "list" },
            (node: Element) => {
              w(x, node, x.c.getListProps?.(), ["wui-virtual-list"]);
            },
            (pl: Place) => {
              const each2 = (x: X, pl: Place, k: string, of: unknown): void =>
                entries(
                  x,
                  pl,
                  k,
                  list(of).map((v) => {
                    const x2 = x.at(new Map<string, unknown>([...(x.i ?? []), ["row", v]]));
                    const k2 = JSON.stringify((it(x2, "row") as unknown as Dyn)?.key);
                    return [
                      k2,
                      () => {
                        el(
                          x2,
                          pl,
                          `${k}.${k2}.13`,
                          { m: ["div", "item"], g: 1 },
                          (node: Element) => {
                            w(x2, node, x2.c.getItemProps?.(it(x2, "row")), [
                              "wui-virtual-list__item",
                            ]);
                          },
                          (pl: Place) => {
                            el(
                              x2,
                              pl,
                              `${k}.${k2}.14`,
                              { m: ["div", "row"], g: 1 },
                              (node: Element) => {
                                w(x2, node, x2.c.getRowProps?.(it(x2, "row")), [
                                  "wui-virtual-list__row",
                                  "wui-comment",
                                ]);
                              },
                              (pl: Place) => {
                                const each3 = (x: X, pl: Place, k: string, of: unknown): void => {
                                  for (const v of list(of)) {
                                    const x3 = x.at(
                                      new Map<string, unknown>([...(x.i ?? []), ["line", v]]),
                                    );
                                    const k3 = JSON.stringify(
                                      (it(x3, "line") as unknown as Dyn)?.id,
                                    );
                                    el(
                                      x3,
                                      pl,
                                      `${k}.${k3}.16`,
                                      { m: ["button", "line"] },
                                      (node: Element) => {
                                        w(x3, node, x3.c.getLineProps?.(it(x3, "line")), [
                                          "wui-comment__line",
                                        ]);
                                      },
                                    );
                                  }
                                };
                                each3(x2, pl, `${k}.${k2}.15`, x2.c.getLines?.(it(x2, "row")));
                                if (
                                  ((it(x2, "row") as unknown as Dyn)?.kind as unknown) === "more"
                                ) {
                                  el(
                                    x2,
                                    pl,
                                    `${k}.${k2}.18`,
                                    { m: ["button", "more"] },
                                    (node: Element) => {
                                      w(x2, node, x2.c.getMoreProps?.(it(x2, "row")), [
                                        "wui-comment__button",
                                      ]);
                                    },
                                    (pl: Place) => {
                                      text(
                                        x2,
                                        pl,
                                        `${k}.${k2}.19`,
                                        x2.c.getMoreLabel?.(it(x2, "row")),
                                      );
                                    },
                                  );
                                  hide(x2, [["button", "fold"]]);
                                } else {
                                  if (slotted(x2, "avatar")) {
                                    el(
                                      x2,
                                      pl,
                                      `${k}.${k2}.21`,
                                      { m: ["div"], sl: ["avatar"] },
                                      (node: Element) => {
                                        w(x2, node, undefined, ["wui-comment__avatar"]);
                                      },
                                    );
                                  } else {
                                  }
                                  el(
                                    x2,
                                    pl,
                                    `${k}.${k2}.23`,
                                    { m: ["div"], g: 1 },
                                    (node: Element) => {
                                      w(x2, node, undefined, ["wui-comment__main"]);
                                    },
                                    (pl: Place) => {
                                      el(
                                        x2,
                                        pl,
                                        `${k}.${k2}.24`,
                                        { m: ["div"] },
                                        (node: Element) => {
                                          w(x2, node, undefined, ["wui-comment__byline"]);
                                        },
                                        (pl: Place) => {
                                          if (
                                            (
                                              (it(x2, "row") as unknown as Dyn)
                                                ?.comment as unknown as Dyn
                                            )?.authorHref !== undefined
                                          ) {
                                            el(
                                              x2,
                                              pl,
                                              `${k}.${k2}.26`,
                                              { m: ["a"] },
                                              (node: Element) => {
                                                w(x2, node, undefined, ["wui-comment__author"], {
                                                  a: {
                                                    href: (
                                                      (it(x2, "row") as unknown as Dyn)
                                                        ?.comment as unknown as Dyn
                                                    )?.authorHref,
                                                  },
                                                });
                                              },
                                              (pl: Place) => {
                                                text(
                                                  x2,
                                                  pl,
                                                  `${k}.${k2}.27`,
                                                  (
                                                    (it(x2, "row") as unknown as Dyn)
                                                      ?.comment as unknown as Dyn
                                                  )?.author,
                                                );
                                              },
                                            );
                                          } else {
                                            if (
                                              (
                                                (it(x2, "row") as unknown as Dyn)
                                                  ?.comment as unknown as Dyn
                                              )?.author !== undefined
                                            ) {
                                              el(
                                                x2,
                                                pl,
                                                `${k}.${k2}.29`,
                                                { m: ["span"] },
                                                (node: Element) => {
                                                  w(x2, node, undefined, ["wui-comment__author"]);
                                                },
                                                (pl: Place) => {
                                                  text(
                                                    x2,
                                                    pl,
                                                    `${k}.${k2}.30`,
                                                    (
                                                      (it(x2, "row") as unknown as Dyn)
                                                        ?.comment as unknown as Dyn
                                                    )?.author,
                                                  );
                                                },
                                              );
                                            } else {
                                            }
                                          }
                                          if (
                                            (
                                              (it(x2, "row") as unknown as Dyn)
                                                ?.comment as unknown as Dyn
                                            )?.writer
                                          ) {
                                            el(
                                              x2,
                                              pl,
                                              `${k}.${k2}.32`,
                                              { m: ["span"] },
                                              (node: Element) => {
                                                w(x2, node, undefined, ["wui-comment__writer"]);
                                              },
                                              (pl: Place) => {
                                                text(
                                                  x2,
                                                  pl,
                                                  `${k}.${k2}.33`,
                                                  commentThreadStrings.writer,
                                                );
                                              },
                                            );
                                          } else {
                                          }
                                          if (x2.c.getReplyText?.(it(x2, "row")) !== undefined) {
                                            el(
                                              x2,
                                              pl,
                                              `${k}.${k2}.35`,
                                              { m: ["span"] },
                                              (node: Element) => {
                                                w(x2, node, undefined, [
                                                  "wui-comment__to",
                                                  (x2.c.getDepth?.(it(x2, "row")) as unknown) ===
                                                  "narrow"
                                                    ? "wui-comment__to--narrow"
                                                    : undefined,
                                                  (x2.c.getDepth?.(it(x2, "row")) as unknown) ===
                                                  "wide"
                                                    ? "wui-comment__to--wide"
                                                    : undefined,
                                                ]);
                                              },
                                              (pl: Place) => {
                                                text(
                                                  x2,
                                                  pl,
                                                  `${k}.${k2}.36`,
                                                  x2.c.getReplyText?.(it(x2, "row")),
                                                );
                                              },
                                            );
                                          } else {
                                          }
                                          if (
                                            (
                                              (it(x2, "row") as unknown as Dyn)
                                                ?.comment as unknown as Dyn
                                            )?.time !== undefined
                                          ) {
                                            el(
                                              x2,
                                              pl,
                                              `${k}.${k2}.38`,
                                              { m: ["span"] },
                                              (node: Element) => {
                                                w(x2, node, undefined, ["wui-comment__time"]);
                                              },
                                              (pl: Place) => {
                                                text(
                                                  x2,
                                                  pl,
                                                  `${k}.${k2}.39`,
                                                  (
                                                    (it(x2, "row") as unknown as Dyn)
                                                      ?.comment as unknown as Dyn
                                                  )?.time,
                                                );
                                              },
                                            );
                                          } else {
                                          }
                                        },
                                      );
                                      el(
                                        x2,
                                        pl,
                                        `${k}.${k2}.40`,
                                        { m: ["div"], g: 1 },
                                        (node: Element) => {
                                          w(x2, node, undefined, ["wui-comment__body"]);
                                        },
                                        (pl: Place) => {
                                          if (slotted(x2, "default")) {
                                            fill(x2, pl, {
                                              comment: (it(x2, "row") as unknown as Dyn)?.comment,
                                            });
                                          } else {
                                            text(
                                              x2,
                                              pl,
                                              `${k}.${k2}.43`,
                                              (
                                                (it(x2, "row") as unknown as Dyn)
                                                  ?.comment as unknown as Dyn
                                              )?.text,
                                            );
                                          }
                                        },
                                      );
                                      el(
                                        x2,
                                        pl,
                                        `${k}.${k2}.44`,
                                        { m: ["div"], q: [["button", "fold"]], sl: ["actions"] },
                                        (node: Element) => {
                                          w(x2, node, undefined, ["wui-comment__foot"]);
                                        },
                                        (pl: Place) => {
                                          if (
                                            (
                                              (it(x2, "row") as unknown as Dyn)
                                                ?.comment as unknown as Dyn
                                            )?.facts !== undefined
                                          ) {
                                            el(
                                              x2,
                                              pl,
                                              `${k}.${k2}.46`,
                                              { m: ["span"] },
                                              (node: Element) => {
                                                w(x2, node, undefined, ["wui-comment__facts"]);
                                              },
                                              (pl: Place) => {
                                                text(
                                                  x2,
                                                  pl,
                                                  `${k}.${k2}.47`,
                                                  (
                                                    (it(x2, "row") as unknown as Dyn)
                                                      ?.comment as unknown as Dyn
                                                  )?.facts,
                                                );
                                              },
                                            );
                                          } else {
                                          }
                                          if (x2.c.hasReplies?.(it(x2, "row"))) {
                                            el(
                                              x2,
                                              pl,
                                              `${k}.${k2}.49`,
                                              { m: ["button", "fold"] },
                                              (node: Element) => {
                                                w(x2, node, x2.c.getFoldProps?.(it(x2, "row")), [
                                                  "wui-comment__button",
                                                ]);
                                              },
                                              (pl: Place) => {
                                                text(
                                                  x2,
                                                  pl,
                                                  `${k}.${k2}.50`,
                                                  x2.c.getFoldLabel?.(it(x2, "row")),
                                                );
                                              },
                                            );
                                          } else {
                                            hide(x2, [["button", "fold"]]);
                                          }
                                          if (slotted(x2, "actions")) {
                                          } else {
                                          }
                                        },
                                      );
                                    },
                                  );
                                  hide(x2, [["button", "more"]]);
                                }
                              },
                            );
                          },
                        );
                      },
                    ];
                  }),
                );
              each2(x, pl, "12", x.c.getRows?.());
            },
          );
          if (x.c.canJump?.()) {
            el(
              x,
              pl,
              "54",
              { m: ["button", "next"] },
              (node: Element) => {
                w(x, node, x.c.getNextProps?.(), ["wui-comment-thread__next"]);
              },
              (pl: Place) => {
                text(x, pl, "55", commentThreadStrings.next);
              },
            );
          } else {
            hide(x, [["button", "next"]]);
          }
        },
      );
    },
    p: {
      comments: [88],
      label: [2],
      openLevels: [4],
      defaultFolds: [16, undefined, undefined, "folds"],
      sorts: [24],
      defaultSort: [2, undefined, undefined, "sort"],
      onLoadMore: [16],
      estimateSize: [16],
      overscan: [4, 1],
      hideHeader: [1, false],
      content: [16],
    },
    rf: [["list", ["div", "list"]]],
    b: [
      [
        effects,
        [
          { w: () => true, run: (x: X) => x.c.observe?.(x.ref("list")) },
          { f: (x: X) => x.c.getRevision?.(), run: (x: X) => x.c.rendered?.() },
        ],
      ],
    ],
    sl: {
      avatar: [
        ["div", "row"],
        ["div", "item"],
        ["div", "list"],
        ["section", "root", 1],
      ],
      default: [
        ["div", "row"],
        ["div", "item"],
        ["div", "list"],
        ["section", "root", 1],
      ],
      actions: [
        ["div", "row"],
        ["div", "item"],
        ["div", "list"],
        ["section", "root", 1],
      ],
    },
    pe: [
      ["div", "sorts"],
      ["button", "sort"],
      ["div", "list"],
      ["div", "item"],
      ["div", "row"],
      ["button", "line"],
      ["button", "more"],
      ["button", "fold"],
      ["button", "next"],
    ],
  },
  k: ["fold", "item", "line", "list", "more", "next", "root", "row", "sort", "sorts"],
  models: {
    folds: [16, "folds-change", (x: X) => x.c.getState?.().folds, "defaultFolds"],
    sort: [2, "sort-change", (x: X) => x.c.getSort?.(), "defaultSort"],
  },
  ctl: (x: X) =>
    createCommentThreadController({
      comments: () => x.p("comments"),
      label: () => x.p("label"),
      openLevels: () => x.p("openLevels"),
      folds: () => ov(x.s, "folds"),
      defaultFolds: x.p("defaultFolds"),
      onFoldsChange: (v: unknown) => ch(x.s, undefined, "folds", v),
      sorts: () => x.p("sorts"),
      sort: () => ov(x.s, "sort"),
      defaultSort: x.p("defaultSort"),
      onSortChange: (v: unknown) => ch(x.s, undefined, "sort", v),
      get onLoadMore() {
        const given = x.p("onLoadMore") as ((...args: unknown[]) => unknown) | undefined;
        return (id: unknown) => {
          x.emit("load-more", { id });
          return given?.(id);
        };
      },
      onReachEnd: (d?: unknown) => x.emit("reachEnd", d),
      get estimateSize() {
        return x.p("estimateSize");
      },
      overscan: () => x.p("overscan"),
      area: () => ctx(x, "wui-scroll-area"),
      direction: readDirection,
      locale: () => locale(x.s.h),
      strings: () => commentThreadStrings,
    } as never),
  cb: binding,
};

/**
 * `<wui-comment-thread>`: CommentThread, upgraded in place from the HTML a consumer writes (see
 * the README's reference).
 */
export class WuiCommentThreadElement extends WuiElement<WuiCommentThreadEventMap> {
  static override readonly family: Family = family;

  /** The comments that answer none, each with its answers. */
  declare comments: readonly ThreadComment[];

  /** What the rows are, for a screen reader. */
  declare label: string | undefined;

  /** How many levels are open until the reader folds or opens one. */
  declare openLevels: number | undefined;

  /** The orders to choose from; none is offered of fewer than two. */
  declare sorts: readonly ThreadSort[] | undefined;

  /** Brings the answers a comment does not hold yet (`more`), by its ID. */
  declare onLoadMore: ((id: string) => void) | undefined;

  /** How tall a comment is until it has been on the page. */
  declare estimateSize: ((comment: ThreadComment, width: number) => number) | undefined;

  /** How many screens of rows are on the page above the view, and below it. */
  declare overscan: number;

  /** Leaves out the line with the number of comments and their order. */
  declare hideHeader: boolean;

  /**
   * What an entry holds: a function of what the entry is, asked once for each and again only when
   * another function is set. It gives a node, several in a fragment, or text.
   */
  declare content:
    | ((scope: {
        comment: NonNullable<
          NonNullable<readonly ThreadRow[]> extends readonly (infer Each)[] ? Each : unknown
        > extends infer Each
          ? Each extends unknown
            ? "comment" extends keyof Each
              ? Each["comment"]
              : undefined
            : never
          : never;
      }) => Node | string | null | undefined)
    | undefined;

  /**
   * The folds now: setting it changes it without an event. Its attribute `folds` is where it
   * starts (what the reader folded (`true`) or opened (`false`) at first, by the comment's ID).
   */
  declare folds: Readonly<Record<string, boolean>>;

  /**
   * The sort now: setting it changes it without an event. Its attribute `sort` is where it starts
   * (the sort at first, while it holds its own state).
   */
  declare sort: string;

  /** Core's method of this name; it does nothing until the element is on the page. */
  scrollToComment(...given: Parameters<CommentThreadController["scrollToComment"]>): void {
    (stateOf(this)?.c as CommentThreadController | undefined)?.scrollToComment(...given);
  }

  /** Core's method of this name; it does nothing until the element is on the page. */
  jump(...given: Parameters<CommentThreadController["jump"]>): void {
    (stateOf(this)?.c as CommentThreadController | undefined)?.jump(...given);
  }
}

/** Registers `<wui-comment-thread>`; safe to call more than once. */
export function defineCommentThread(): void {
  define("wui-comment-thread", WuiCommentThreadElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-comment-thread": WuiCommentThreadElement;
  }
}
