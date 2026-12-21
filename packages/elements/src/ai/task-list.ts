// Generated from packages/core/src/blueprint/components/ai/task-list.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated bb44006b881a4ebf
import { createTaskListController, type Task, type TaskListAnnounce } from "@weiui/core/ai";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import {
  attr,
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "../runtime/element.js";
import { concat } from "../runtime/expr.js";
import { it } from "../runtime/item.js";
import { binding } from "../runtime/models.js";
import { part } from "../runtime/nest.js";
import { discover } from "../runtime/parts.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { el, hide, list, lit, slot, text } from "../runtime/render.js";
import { syncs } from "../runtime/syncs.js";

/** The events `<wui-task-list>` and its parts dispatch. */
export interface WuiTaskListEventMap extends HTMLElementEventMap {}

/** TaskList's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "task-list",
  root: {
    n: "TaskList",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), []);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            {
              m: ["div", "header"],
              q: [
                ["h{headingLevel}", "heading"],
                ["span", "progress"],
              ],
            },
            (node: Element) => {
              w(x, node, x.c.getHeaderProps?.(), []);
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "3",
                { t: (x: X) => `h${x.p("headingLevel") ?? ""}`, m: ["h{headingLevel}", "heading"] },
                (node: Element) => {
                  w(x, node, x.c.getHeadingProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "4", x.c.getLabel?.());
                },
              );
              lit(x, pl, "5", " ");
              el(
                x,
                pl,
                "6",
                { m: ["span", "progress"] },
                (node: Element) => {
                  w(x, node, x.c.getProgressProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "7", x.c.getProgressText?.());
                },
              );
            },
          );
          el(
            x,
            pl,
            "8",
            { m: ["ol", "list"], sl: ["default"] },
            (node: Element) => {
              w(
                x,
                node,
                x.c.getListProps?.(
                  attr(x, "aria-label") !== undefined || attr(x, "aria-labelledby") !== undefined,
                ),
                [],
                {
                  d: {
                    "aria-label": attr(x, "aria-label"),
                    "aria-labelledby": attr(x, "aria-labelledby"),
                    "aria-describedby": attr(x, "aria-describedby"),
                  },
                },
              );
            },
            (pl: Place) => {
              slot(x, pl, "default", (pl: Place) => {
                const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const v of list(of)) {
                    const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["task", v]]));
                    const k1 = JSON.stringify((it(x1, "task") as unknown as Dyn)?.id);
                    part(x1, pl, `${k}.${k1}.11`, "li", "item", { task: it(x1, "task") });
                  }
                };
                each1(x, pl, "10", x.p("tasks"));
              });
            },
          );
        },
      );
    },
    p: { id: [2], tasks: [88], label: [2], announce: [2, "failures"], headingLevel: [4, 3] },
    b: [[syncs, [["syncTasks", (x: X) => x.p("tasks")]]]],
    sl: {
      default: [
        ["ol", "list"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["div", "header"],
      ["h{headingLevel}", "heading"],
      ["span", "progress"],
      ["ol", "list"],
    ],
  },
  parts: {
    item: {
      n: "TaskListItem",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "12",
          { m: ["li", "item", 1] },
          (node: Element) => {
            w(x, node, x.c.getItemProps?.(x.p("task")), []);
          },
          (pl: Place) => {
            el(x, pl, "13", { m: ["span", "itemIcon"] }, (node: Element) => {
              w(x, node, x.c.getItemIconProps?.(x.p("task")), []);
            });
            el(
              x,
              pl,
              "14",
              { m: ["span", "itemStatus"] },
              (node: Element) => {
                w(x, node, x.c.getItemStatusProps?.(x.p("task")), []);
              },
              (pl: Place) => {
                text(
                  x,
                  pl,
                  "15",
                  concat(x.c.getStatusText?.((x.p("task") as unknown as Dyn)?.status), ": "),
                );
              },
            );
            el(
              x,
              pl,
              "16",
              { m: ["span", "itemTitle"] },
              (node: Element) => {
                w(x, node, x.c.getItemTitleProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "17", (x.p("task") as unknown as Dyn)?.title);
              },
            );
            if ((x.p("task") as unknown as Dyn)?.detail !== undefined) {
              lit(x, pl, "19", " ");
              el(
                x,
                pl,
                "20",
                { m: ["span", "itemDetail"] },
                (node: Element) => {
                  w(x, node, x.c.getItemDetailProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "21", (x.p("task") as unknown as Dyn)?.detail);
                },
              );
            } else {
              hide(x, [["span", "itemDetail"]]);
            }
            if (((x.p("task") as unknown as Dyn)?.children as unknown as Dyn)?.length) {
              el(
                x,
                pl,
                "23",
                {
                  m: ["ol", "sublist"],
                  q: [
                    ["li", "item"],
                    ["span", "itemIcon"],
                    ["span", "itemStatus"],
                    ["span", "itemTitle"],
                    ["span", "itemDetail"],
                    ["ol", "sublist"],
                  ],
                },
                (node: Element) => {
                  w(x, node, x.c.getSublistProps?.(), []);
                },
                (pl: Place) => {
                  const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                    for (const v of list(of)) {
                      const x2 = x.at(new Map<string, unknown>([...(x.i ?? []), ["subtask", v]]));
                      const k2 = JSON.stringify((it(x2, "subtask") as unknown as Dyn)?.id);
                      el(
                        x2,
                        pl,
                        `${k}.${k2}.25`,
                        {
                          m: ["li", "item"],
                          q: [
                            ["span", "itemIcon"],
                            ["span", "itemStatus"],
                            ["span", "itemTitle"],
                            ["span", "itemDetail"],
                            ["ol", "sublist"],
                          ],
                        },
                        (node: Element) => {
                          w(x2, node, x2.c.getItemProps?.(it(x2, "subtask")), []);
                        },
                        (pl: Place) => {
                          el(
                            x2,
                            pl,
                            `${k}.${k2}.26`,
                            { m: ["span", "itemIcon"] },
                            (node: Element) => {
                              w(x2, node, x2.c.getItemIconProps?.(it(x2, "subtask")), []);
                            },
                          );
                          el(
                            x2,
                            pl,
                            `${k}.${k2}.27`,
                            { m: ["span", "itemStatus"] },
                            (node: Element) => {
                              w(x2, node, x2.c.getItemStatusProps?.(it(x2, "subtask")), []);
                            },
                            (pl: Place) => {
                              text(
                                x2,
                                pl,
                                `${k}.${k2}.28`,
                                concat(
                                  x2.c.getStatusText?.(
                                    (it(x2, "subtask") as unknown as Dyn)?.status,
                                  ),
                                  ": ",
                                ),
                              );
                            },
                          );
                          el(
                            x2,
                            pl,
                            `${k}.${k2}.29`,
                            { m: ["span", "itemTitle"] },
                            (node: Element) => {
                              w(x2, node, x2.c.getItemTitleProps?.(), []);
                            },
                            (pl: Place) => {
                              text(
                                x2,
                                pl,
                                `${k}.${k2}.30`,
                                (it(x2, "subtask") as unknown as Dyn)?.title,
                              );
                            },
                          );
                          if ((it(x2, "subtask") as unknown as Dyn)?.detail !== undefined) {
                            lit(x2, pl, `${k}.${k2}.32`, " ");
                            el(
                              x2,
                              pl,
                              `${k}.${k2}.33`,
                              { m: ["span", "itemDetail"] },
                              (node: Element) => {
                                w(x2, node, x2.c.getItemDetailProps?.(), []);
                              },
                              (pl: Place) => {
                                text(
                                  x2,
                                  pl,
                                  `${k}.${k2}.34`,
                                  (it(x2, "subtask") as unknown as Dyn)?.detail,
                                );
                              },
                            );
                          } else {
                            hide(x2, [["span", "itemDetail"]]);
                          }
                          if (
                            ((it(x2, "subtask") as unknown as Dyn)?.children as unknown as Dyn)
                              ?.length
                          ) {
                            el(
                              x2,
                              pl,
                              `${k}.${k2}.36`,
                              { m: ["ol", "sublist"] },
                              (node: Element) => {
                                w(x2, node, x2.c.getSublistProps?.(), []);
                              },
                              (pl: Place) => {
                                each2(
                                  x2,
                                  pl,
                                  `${k}.${k2}.37`,
                                  (it(x2, "subtask") as unknown as Dyn)?.children ?? [],
                                );
                              },
                            );
                          } else {
                            hide(x2, [["ol", "sublist"]]);
                          }
                        },
                      );
                    }
                  };
                  each2(x, pl, "24", (x.p("task") as unknown as Dyn)?.children ?? []);
                },
              );
            } else {
              hide(x, [
                ["ol", "sublist"],
                ["li", "item"],
                ["span", "itemIcon"],
                ["span", "itemStatus"],
                ["span", "itemTitle"],
                ["span", "itemDetail"],
                ["ol", "sublist"],
              ]);
            }
          },
        );
      },
      p: { task: [16] },
    },
  },
  k: [
    "header",
    "heading",
    "item",
    "itemDetail",
    "itemIcon",
    "itemStatus",
    "itemTitle",
    "list",
    "progress",
    "root",
    "sublist",
  ],
  ctl: (x: X) =>
    createTaskListController({
      id: x.s.id(),
      tasks: () => x.p("tasks"),
      label: () => x.p("label"),
      announce: () => x.p("announce"),
      strings: () => aiStringsFor(x.s.h),
      locale: () => locale(x.s.h),
      announcer: announcer(x),
      reducedMotion: () => reducedMotion(),
    } as never),
  pd: discover,
  cb: binding,
  names: ["aria-describedby", "aria-label", "aria-labelledby"],
};

/**
 * `<wui-task-list>`: TaskList, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiTaskListElement extends WuiElement<WuiTaskListEventMap> {
  static override readonly family: Family = family;

  declare tasks: readonly Task[];

  /** The heading. */
  declare label: string | undefined;

  /** What is said: failures and the end, also each task done, or nothing. */
  declare announce: TaskListAnnounce;

  /** The heading's level. */
  declare headingLevel: 2 | 3 | 4 | 5 | 6;
}

/** Registers `<wui-task-list>`; safe to call more than once. */
export function defineTaskList(): void {
  define("wui-task-list", WuiTaskListElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-task-list": WuiTaskListElement;
  }
}
