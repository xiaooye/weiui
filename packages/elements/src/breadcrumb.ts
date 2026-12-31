// Generated from packages/core/src/blueprint/components/breadcrumb.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 25d416afe796eccd
import { breadcrumbStrings, semanticPart, trailEllipsisAfter, trailShows } from "@weiui/core";
import { ctx } from "./runtime/context.js";
import {
  type Dyn,
  define,
  type Family,
  type Part,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { discover } from "./runtime/parts.js";
import { registeredAt, registryAround } from "./runtime/registry.js";
import { el, hide, lit, slot, unslot, use } from "./runtime/render.js";

/** The events `<wui-breadcrumb>` and its parts dispatch. */
export interface WuiBreadcrumbEventMap extends HTMLElementEventMap {}

/** Breadcrumb's plan, compiled: its parts, its models and its controller. */
const breadcrumbEllipsisPart: Part = {
  n: "BreadcrumbEllipsis",
  r: (x: X, pl: Place) => {
    el(
      x,
      pl,
      "9",
      { m: ["li", undefined, 1] },
      (node: Element) => {
        w(x, node, undefined, ["wui-breadcrumb__ellipsis"], {
          d: { "aria-label": (breadcrumbStrings as unknown as Dyn)?.more },
        });
      },
      (pl: Place) => {
        el(
          x,
          pl,
          "10",
          { m: ["span"] },
          (node: Element) => {
            w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
          },
          (pl: Place) => {
            lit(x, pl, "11", "…");
          },
        );
      },
    );
  },
};
const family: Family = {
  t: "breadcrumb",
  root: {
    n: "Breadcrumb",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["nav", undefined, 1] },
        (node: Element) => {
          w(
            x,
            node,
            { attributes: semanticPart("breadcrumb", "root", {} as never) },
            ["wui-breadcrumb"],
            {
              d: { role: "navigation", "aria-label": (breadcrumbStrings as unknown as Dyn)?.label },
            },
          );
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            { m: ["ol"], sl: ["default"], w: 1 },
            (node: Element) => {
              w(x, node, undefined, ["wui-breadcrumb__list"]);
            },
            (pl: Place) => {
              slot(x, pl, "default", undefined, 1);
            },
          );
        },
      );
    },
    p: { maxItems: [4] },
    pv: ["maxItems"],
    sl: { default: [["nav", undefined, 1]] },
  },
  parts: {
    item: {
      n: "BreadcrumbItem",
      r: (x: X, pl: Place) => {
        if (
          trailShows(
            registryAround(x, "wui-breadcrumb", [
              ['[data-part="item"]', "item"],
              ['[data-part="separator"]', "separator"],
            ]) as never,
            registeredAt(x, "wui-breadcrumb", [
              ['[data-part="item"]', "item"],
              ['[data-part="separator"]', "separator"],
            ]) as never,
            (ctx(x, "wui-breadcrumb") as unknown as Dyn)?.maxItems as never,
          )
        ) {
          el(
            x,
            pl,
            "5",
            { m: ["li", undefined, 1] },
            (node: Element) => {
              w(
                x,
                node,
                undefined,
                ["wui-breadcrumb__item", x.p("lines") !== undefined ? "wui-truncate" : undefined],
                { a: { "aria-current": x.p("active") ? "page" : undefined } },
              );
            },
            (pl: Place) => {
              slot(x, pl, "default");
            },
          );
        } else {
          hide(x, [["li", undefined, 1]]);
          unslot(x, ["default"]);
        }
        if (
          trailEllipsisAfter(
            registryAround(x, "wui-breadcrumb", [
              ['[data-part="item"]', "item"],
              ['[data-part="separator"]', "separator"],
            ]) as never,
            registeredAt(x, "wui-breadcrumb", [
              ['[data-part="item"]', "item"],
              ['[data-part="separator"]', "separator"],
            ]) as never,
            (ctx(x, "wui-breadcrumb") as unknown as Dyn)?.maxItems as never,
          )
        ) {
          use(x, pl, breadcrumbEllipsisPart, {});
        } else {
        }
      },
      fr: 1,
      p: { active: [1, false], lines: [4] },
      rf: [["item", 0]],
      sl: { default: [["li", undefined, 1]] },
    },
    separator: {
      n: "BreadcrumbSeparator",
      r: (x: X, pl: Place) => {
        if (
          trailShows(
            registryAround(x, "wui-breadcrumb", [
              ['[data-part="item"]', "item"],
              ['[data-part="separator"]', "separator"],
            ]) as never,
            registeredAt(x, "wui-breadcrumb", [
              ['[data-part="item"]', "item"],
              ['[data-part="separator"]', "separator"],
            ]) as never,
            (ctx(x, "wui-breadcrumb") as unknown as Dyn)?.maxItems as never,
          )
        ) {
          el(
            x,
            pl,
            "13",
            { m: ["span", undefined, 1] },
            (node: Element) => {
              w(x, node, undefined, ["wui-breadcrumb__separator"], {
                a: { "aria-hidden": "true" },
              });
            },
            (pl: Place) => {
              slot(x, pl, "default", (pl: Place) => {
                lit(x, pl, "15", "/", 1);
              });
            },
          );
        } else {
          hide(x, [["span", undefined, 1]]);
          unslot(x, ["default"]);
        }
        if (
          trailEllipsisAfter(
            registryAround(x, "wui-breadcrumb", [
              ['[data-part="item"]', "item"],
              ['[data-part="separator"]', "separator"],
            ]) as never,
            registeredAt(x, "wui-breadcrumb", [
              ['[data-part="item"]', "item"],
              ['[data-part="separator"]', "separator"],
            ]) as never,
            (ctx(x, "wui-breadcrumb") as unknown as Dyn)?.maxItems as never,
          )
        ) {
          use(x, pl, breadcrumbEllipsisPart, {});
        } else {
        }
      },
      fr: 1,
      rf: [["separator", 0]],
      sl: { default: [["span", undefined, 1]] },
    },
    ellipsis: {
      n: "BreadcrumbEllipsis",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "18",
          { m: ["li", undefined, 1] },
          (node: Element) => {
            w(x, node, undefined, ["wui-breadcrumb__ellipsis"], {
              d: { "aria-label": (breadcrumbStrings as unknown as Dyn)?.more },
            });
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "19",
              { m: ["span"] },
              (node: Element) => {
                w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
              },
              (pl: Place) => {
                lit(x, pl, "20", "…");
              },
            );
          },
        );
      },
    },
  },
  k: ["ellipsis", "item", "separator"],
  pd: discover,
};

/**
 * `<wui-breadcrumb>`: Breadcrumb, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiBreadcrumbElement extends WuiElement<WuiBreadcrumbEventMap> {
  static override readonly family: Family = family;

  /** At most how many items it shows; the rest are put in one item. */
  declare maxItems: number | undefined;
}

/** Registers `<wui-breadcrumb>`; safe to call more than once. */
export function defineBreadcrumb(): void {
  define("wui-breadcrumb", WuiBreadcrumbElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-breadcrumb": WuiBreadcrumbElement;
  }
}
