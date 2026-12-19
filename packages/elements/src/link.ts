// Generated from packages/core/src/blueprint/components/link.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated ced2c422456f140a
import { isExternalHref, semanticPart } from "@weiui/core";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { el, lit, slot } from "./runtime/render.js";

/** The events `<wui-link>` and its parts dispatch. */
export interface WuiLinkEventMap extends HTMLElementEventMap {}

/** Link's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "link",
  root: {
    n: "Link",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["a", undefined, 1] },
        (node: Element) => {
          w(x, node, { attributes: semanticPart("link", "root", {} as never) }, ["wui-link"], {
            a: {
              href: x.p("href"),
              "data-external":
                (x.p("external") ?? isExternalHref(x.p("href") as never)) ? "" : undefined,
              "data-underline": x.p("underline"),
              target:
                (x.p("external") ?? isExternalHref(x.p("href") as never)) ? "_blank" : undefined,
              rel:
                (x.p("external") ?? isExternalHref(x.p("href") as never))
                  ? "noopener noreferrer"
                  : undefined,
            },
            fa: 1,
          });
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
          if (
            (x.p("external") ?? isExternalHref(x.p("href") as never)) &&
            x.p("showExternalIcon")
          ) {
            el(
              x,
              pl,
              "4",
              { m: ["span"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-link__external-icon"], {
                  a: { "aria-hidden": "true" },
                });
              },
              (pl: Place) => {
                lit(x, pl, "5", "↗");
              },
            );
          } else {
          }
        },
      );
    },
    p: { href: [2], external: [1], underline: [2, "always"], showExternalIcon: [1, true] },
    o: ["a", undefined, 1],
    sl: { default: [["a", undefined, 1]] },
  },
  k: [],
};

/**
 * `<wui-link>`: Link, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiLinkElement extends WuiElement<WuiLinkEventMap> {
  static override readonly family: Family = family;

  /** Where it leads. */
  declare href: string | undefined;

  /** Whether it leads off the site. Default: told from `href`. */
  declare external: boolean | undefined;

  /** When its text is underlined. */
  declare underline: "always" | "hover" | "none";

  /** Whether an external link draws its icon. */
  declare showExternalIcon: boolean;
}

/** Registers `<wui-link>`; safe to call more than once. */
export function defineLink(): void {
  define("wui-link", WuiLinkElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-link": WuiLinkElement;
  }
}
