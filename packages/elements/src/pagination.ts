// Generated from packages/core/src/blueprint/components/pagination.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 22976673c1fe52b8
import { formatFor, paginationStrings } from "@weiui/core";
import { createPaginationController } from "@weiui/core/controllers";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { concat, method } from "./runtime/expr.js";
import { it } from "./runtime/item.js";
import { binding, ch, ov } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, list, lit, text } from "./runtime/render.js";

/** The events `<wui-pagination>` and its parts dispatch. */
export interface WuiPaginationEventMap extends HTMLElementEventMap {
  /** The page a user asked for. Cancelable: preventing it keeps the page as it was. */
  "page-change": CustomEvent<number>;
  /** The pageSize a user asked for. Cancelable: preventing it keeps the pageSize as it was. */
  "page-size-change": CustomEvent<number>;
}

/** Pagination's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "pagination",
  root: {
    n: "Pagination",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["nav", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-pagination"], { d: { role: "navigation" } });
        },
        (pl: Place) => {
          if (x.p("showTotal") && x.c.getRangeText?.() !== undefined) {
            el(
              x,
              pl,
              "3",
              { m: ["span"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-pagination__total"]);
              },
              (pl: Place) => {
                text(x, pl, "4", x.c.getRangeText?.());
              },
            );
          } else {
          }
          if (x.p("showFirstLast")) {
            el(
              x,
              pl,
              "6",
              { m: ["button", "first"] },
              (node: Element) => {
                w(x, node, x.c.getFirstProps?.(), ["wui-pagination__btn"]);
              },
              (pl: Place) => {
                lit(x, pl, "7", "«");
              },
            );
          } else {
            hide(x, [["button", "first"]]);
          }
          el(
            x,
            pl,
            "8",
            { m: ["button", "previous"] },
            (node: Element) => {
              w(x, node, x.c.getPreviousProps?.(), ["wui-pagination__btn"]);
            },
            (pl: Place) => {
              lit(x, pl, "9", "‹");
            },
          );
          const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
            for (const v of list(of)) {
              const x1 = x.at(new Map<string, unknown>([...(x.i ?? []), ["entry", v]]));
              const k1 = JSON.stringify(
                ((it(x1, "entry") as unknown as Dyn)?.type as unknown) === "page"
                  ? concat((it(x1, "entry") as unknown as Dyn)?.page)
                  : concat("gap-", (it(x1, "entry") as unknown as Dyn)?.side),
              );
              if (((it(x1, "entry") as unknown as Dyn)?.type as unknown) === "page") {
                el(
                  x1,
                  pl,
                  `${k}.${k1}.12`,
                  { m: ["button", "item"] },
                  (node: Element) => {
                    w(x1, node, x1.c.getItemProps?.((it(x1, "entry") as unknown as Dyn)?.page), [
                      "wui-pagination__btn",
                    ]);
                  },
                  (pl: Place) => {
                    text(
                      x1,
                      pl,
                      `${k}.${k1}.13`,
                      method(
                        formatFor(locale(x1.s.h)),
                        "number",
                        (it(x1, "entry") as unknown as Dyn)?.page,
                      ),
                    );
                  },
                );
                hide(x1, [["span", "ellipsis"]]);
              } else {
                el(
                  x1,
                  pl,
                  `${k}.${k1}.14`,
                  { m: ["span", "ellipsis"] },
                  (node: Element) => {
                    w(x1, node, x1.c.getEllipsisProps?.(), ["wui-pagination__ellipsis"]);
                  },
                  (pl: Place) => {
                    lit(x1, pl, `${k}.${k1}.15`, "…");
                  },
                );
                hide(x1, [["button", "item"]]);
              }
            }
          };
          each1(x, pl, "10", x.c.getPageItems?.());
          el(
            x,
            pl,
            "16",
            { m: ["button", "next"] },
            (node: Element) => {
              w(x, node, x.c.getNextProps?.(), ["wui-pagination__btn"]);
            },
            (pl: Place) => {
              lit(x, pl, "17", "›");
            },
          );
          if (x.p("showFirstLast")) {
            el(
              x,
              pl,
              "19",
              { m: ["button", "last"] },
              (node: Element) => {
                w(x, node, x.c.getLastProps?.(), ["wui-pagination__btn"]);
              },
              (pl: Place) => {
                lit(x, pl, "20", "»");
              },
            );
          } else {
            hide(x, [["button", "last"]]);
          }
          if (x.p("pageSizeOptions") !== undefined) {
            el(
              x,
              pl,
              "22",
              { m: ["label"], q: [["select", "pageSizeSelect"]] },
              (node: Element) => {
                w(x, node, undefined, ["wui-pagination__page-size"]);
              },
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "23",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-pagination__page-size-label"]);
                  },
                  (pl: Place) => {
                    text(x, pl, "24", paginationStrings.pageSizeLabel);
                  },
                );
                el(
                  x,
                  pl,
                  "25",
                  { m: ["select", "pageSizeSelect"] },
                  (node: Element) => {
                    w(x, node, x.c.getPageSizeSelectProps?.(), [
                      "wui-pagination__page-size-select",
                    ]);
                  },
                  (pl: Place) => {
                    const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                      for (const v of list(of)) {
                        const x2 = x.at(new Map<string, unknown>([...(x.i ?? []), ["option", v]]));
                        const k2 = JSON.stringify(it(x2, "option"));
                        el(
                          x2,
                          pl,
                          `${k}.${k2}.27`,
                          { m: ["option"] },
                          (node: Element) => {
                            w(x2, node, undefined, [], { a: { value: it(x2, "option") } });
                          },
                          (pl: Place) => {
                            text(x2, pl, `${k}.${k2}.28`, it(x2, "option"));
                          },
                        );
                      }
                    };
                    each2(x, pl, "26", x.p("pageSizeOptions"));
                  },
                );
              },
            );
          } else {
            hide(x, [["label"], ["select", "pageSizeSelect"]]);
          }
          if (x.p("jumpInput")) {
            el(
              x,
              pl,
              "30",
              { m: ["span"], q: [["input", "jumpInput"]] },
              (node: Element) => {
                w(x, node, undefined, ["wui-pagination__jump"]);
              },
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "31",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-pagination__jump-label"]);
                  },
                  (pl: Place) => {
                    text(x, pl, "32", paginationStrings.jumpLabel);
                  },
                );
                el(x, pl, "33", { m: ["input", "jumpInput"] }, (node: Element) => {
                  w(x, node, x.c.getJumpInputProps?.(), ["wui-pagination__jump-input"]);
                });
              },
            );
          } else {
            hide(x, [["input", "jumpInput"]]);
          }
        },
      );
    },
    p: {
      id: [2],
      totalPages: [4, 1],
      siblingCount: [4, 1],
      defaultPage: [4, 1, undefined, "page"],
      defaultPageSize: [4, undefined, undefined, "pageSize"],
      total: [4],
      size: [2, "md"],
      showFirstLast: [1, false],
      showTotal: [1, false],
      jumpInput: [1, false],
      pageSizeOptions: [12],
    },
  },
  k: [
    "ellipsis",
    "first",
    "item",
    "jumpInput",
    "last",
    "next",
    "pageSizeSelect",
    "previous",
    "root",
  ],
  models: {
    page: [4, "page-change", (x: X) => x.c.getPage?.(), "defaultPage"],
    pageSize: [4, "page-size-change", (x: X) => x.c.getPageSize?.(), "defaultPageSize"],
  },
  ctl: (x: X) =>
    createPaginationController({
      id: x.s.id(),
      totalPages: () => x.p("totalPages"),
      siblingCount: () => x.p("siblingCount"),
      page: () => ov(x.s, "page"),
      defaultPage: x.p("defaultPage"),
      onPageChange: (v: unknown) => ch(x.s, undefined, "page", v),
      pageSize: () => ov(x.s, "pageSize"),
      defaultPageSize: x.p("defaultPageSize"),
      onPageSizeChange: (v: unknown) => ch(x.s, undefined, "pageSize", v),
      total: () => x.p("total"),
      size: x.p("size"),
      locale: () => locale(x.s.h),
      strings: () => paginationStrings,
    } as never),
  cb: binding,
};

/**
 * `<wui-pagination>`: Pagination, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiPaginationElement extends WuiElement<WuiPaginationEventMap> {
  static override readonly family: Family = family;

  declare totalPages: number;

  /** How many pages to show on each side of the current one. */
  declare siblingCount: number;

  /** The number of records across all pages, for `getShownRange`. */
  declare total: number | undefined;

  /** The size variant, as `data-size` on the root. */
  declare size: "sm" | "md" | "lg";

  /** Shows the moves to the first and last page. */
  declare showFirstLast: boolean;

  /** Shows the records shown against `total` ("1–10 of 95"). */
  declare showTotal: boolean;

  /** Shows a field that goes to the page typed. */
  declare jumpInput: boolean;

  /** The page sizes offered, by a native select; none without it. */
  declare pageSizeOptions: number[] | undefined;

  /**
   * The page now: setting it changes it without an event. Its attribute `page` is where it starts
   * (the page at first, while it holds its own state).
   */
  declare page: number;

  /**
   * The pageSize now: setting it changes it without an event. Its attribute `page-size` is where
   * it starts (the pageSize at first, while it holds its own state).
   */
  declare pageSize: number;
}

/** Registers `<wui-pagination>`; safe to call more than once. */
export function definePagination(): void {
  define("wui-pagination", WuiPaginationElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-pagination": WuiPaginationElement;
  }
}
