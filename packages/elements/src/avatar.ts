// Generated from packages/core/src/blueprint/components/avatar.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 8e032983b24efedf
import { initialsOf, nameColorOf, semanticPart } from "@weiui/core";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { math } from "./runtime/expr.js";
import { discover } from "./runtime/parts.js";
import { registeredAt } from "./runtime/registry.js";
import { el, slot, text, unslot } from "./runtime/render.js";

/** The events `<wui-avatar>` and its parts dispatch. */
export interface WuiAvatarEventMap extends HTMLElementEventMap {}

/** Avatar's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "avatar",
  root: {
    n: "Avatar",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["span", undefined, 1] },
        (node: Element) => {
          w(x, node, { attributes: semanticPart("avatar", "root", {} as never) }, [
            "wui-avatar",
            x.p("name") !== undefined &&
            (x.p("colorFromName") ?? true) &&
            (nameColorOf((x.p("name") ?? "") as never) as unknown) === "primary"
              ? "wui-avatar--primary"
              : undefined,
            x.p("name") !== undefined &&
            (x.p("colorFromName") ?? true) &&
            (nameColorOf((x.p("name") ?? "") as never) as unknown) === "success"
              ? "wui-avatar--success"
              : undefined,
            x.p("name") !== undefined &&
            (x.p("colorFromName") ?? true) &&
            (nameColorOf((x.p("name") ?? "") as never) as unknown) === "warning"
              ? "wui-avatar--warning"
              : undefined,
            x.p("name") !== undefined &&
            (x.p("colorFromName") ?? true) &&
            (nameColorOf((x.p("name") ?? "") as never) as unknown) === "destructive"
              ? "wui-avatar--destructive"
              : undefined,
            (
              { sm: "wui-avatar--sm", lg: "wui-avatar--lg", xl: "wui-avatar--xl" } as Record<
                string,
                string
              >
            )[String(x.p("size") ?? "md")],
          ]);
        },
        (pl: Place) => {
          if (x.p("src") !== undefined && !(x.n.v.has("failed") ? x.n.v.get("failed") : false)) {
            el(x, pl, "3", { m: ["img"] }, (node: Element) => {
              w(x, node, undefined, ["wui-avatar__image"], {
                a: {
                  src: x.p("src"),
                  alt: x.p("alt") ?? x.p("name") ?? "",
                  "data-alt-missing": x.p("alt") !== undefined || x.p("name") ? undefined : "",
                },
                on: { error: () => x.so("failed", true) },
              });
            });
            unslot(x, ["default"]);
          } else {
            slot(x, pl, "default", (pl: Place) => {
              if (x.p("name") !== undefined) {
                el(
                  x,
                  pl,
                  "6",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-avatar__fallback"]);
                  },
                  (pl: Place) => {
                    text(x, pl, "7", initialsOf(x.p("name") as never));
                  },
                );
              } else {
              }
            });
          }
        },
      );
    },
    p: { name: [2], colorFromName: [1], src: [2], alt: [2], size: [2, "md"] },
    rf: [["avatar", 0]],
    b: [[checks, { c: { image: "Avatar" } }]],
    when: (x: X) =>
      !(ctx(x, "wui-avatar-group") !== undefined) ||
      math(
        "\u003c",
        registeredAt(x, "wui-avatar-group", [["wui-avatar", "item"]]),
        (ctx(x, "wui-avatar-group") as unknown as Dyn)?.max ?? 0,
      ),
    sl: { default: [["span", undefined, 1]] },
  },
  parts: {
    image: {
      n: "AvatarImage",
      r: (x: X, pl: Place) => {
        el(x, pl, "8", { m: ["img", undefined, 1] }, (node: Element) => {
          w(x, node, undefined, ["wui-avatar__image"], {
            a: {
              alt: x.p("alt") ?? "",
              "data-alt-missing": x.p("alt") !== undefined ? undefined : "",
            },
          });
        });
      },
      p: { alt: [2] },
      b: [[checks, { c: { image: "AvatarImage" } }]],
    },
    fallback: {
      n: "AvatarFallback",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "9",
          { m: ["span", undefined, 1] },
          (node: Element) => {
            w(x, node, undefined, ["wui-avatar__fallback"]);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["span", undefined, 1]] },
    },
  },
  k: ["fallback", "image"],
  pd: discover,
};

/**
 * `<wui-avatar>`: Avatar, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiAvatarElement extends WuiElement<WuiAvatarEventMap> {
  static override readonly family: Family = family;

  /** Whose it is: their initials stand in for a picture. */
  declare name: string | undefined;

  /** Whether its background is the color of its name. Default: when it has a name. */
  declare colorFromName: boolean | undefined;

  /** The picture. */
  declare src: string | undefined;

  /** What the picture shows. Default: the name. */
  declare alt: string | undefined;

  /** @remarks Diameter of the avatar. */
  declare size: "sm" | "md" | "lg" | "xl";
}

/** Registers `<wui-avatar>`; safe to call more than once. */
export function defineAvatar(): void {
  define("wui-avatar", WuiAvatarElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-avatar": WuiAvatarElement;
  }
}
