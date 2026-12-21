// Generated from packages/core/src/blueprint/components/avatar-group.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 38ca65f1059217b3
import { avatarStrings, formatFor, semanticPart } from "@weiui/core";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { concat, math, method } from "./runtime/expr.js";
import { locale } from "./runtime/provided.js";
import { registry } from "./runtime/registry.js";
import { el, slot, text } from "./runtime/render.js";

/** The events `<wui-avatar-group>` and its parts dispatch. */
export interface WuiAvatarGroupEventMap extends HTMLElementEventMap {}

/** AvatarGroup's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "avatar-group",
  root: {
    n: "AvatarGroup",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", undefined, 1] },
        (node: Element) => {
          w(x, node, { attributes: semanticPart("avatar-group", "root", {} as never) }, [
            "wui-avatar-group",
          ]);
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
          if (
            math(
              ">",
              math(
                "-",
                (registry(x, "wui-avatar-group", [["wui-avatar", "item"]]) as unknown as Dyn)
                  ?.length,
                x.p("max"),
              ),
              0,
            )
          ) {
            el(
              x,
              pl,
              "4",
              { m: ["span"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-avatar", "wui-avatar--overflow"], {
                  a: {
                    role: "img",
                    "aria-label": method(
                      avatarStrings,
                      "more",
                      math(
                        "-",
                        (
                          registry(x, "wui-avatar-group", [
                            ["wui-avatar", "item"],
                          ]) as unknown as Dyn
                        )?.length,
                        x.p("max"),
                      ),
                      formatFor(locale(x.s.h)),
                    ),
                  },
                });
              },
              (pl: Place) => {
                text(
                  x,
                  pl,
                  "5",
                  concat(
                    "+",
                    math(
                      "-",
                      (registry(x, "wui-avatar-group", [["wui-avatar", "item"]]) as unknown as Dyn)
                        ?.length,
                      x.p("max"),
                    ),
                  ),
                );
              },
            );
          } else {
          }
        },
      );
    },
    p: { max: [4, 3] },
    pv: ["max"],
    sl: { default: [["div", undefined, 1]] },
  },
  k: [],
};

/**
 * `<wui-avatar-group>`: AvatarGroup, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiAvatarGroupElement extends WuiElement<WuiAvatarGroupEventMap> {
  static override readonly family: Family = family;

  /** At most how many it shows. */
  declare max: number;
}

/** Registers `<wui-avatar-group>`; safe to call more than once. */
export function defineAvatarGroup(): void {
  define("wui-avatar-group", WuiAvatarGroupElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-avatar-group": WuiAvatarGroupElement;
  }
}
