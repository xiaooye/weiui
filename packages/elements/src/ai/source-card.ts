// Generated from packages/core/src/blueprint/components/ai/source-card.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 514f081bca3a9f39
import { createSourceCardController, type SourcePart } from "@weiui/core/ai";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  WuiElement,
  w,
  type X,
} from "../runtime/element.js";
import { hear, ls } from "../runtime/listens.js";
import { binding } from "../runtime/models.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { el, hide, slot, text } from "../runtime/render.js";

/** The events `<wui-source-card>` and its parts dispatch. */
export interface WuiSourceCardEventMap extends HTMLElementEventMap {
  /**
   * SourceCard's `open`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  open: CustomEvent<unknown>;
}

/** SourceCard's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "source-card",
  root: {
    n: "SourceCard",
    r: (x: X, pl: Place) => {
      if ((x.c.getElement?.() as unknown) === "a") {
        el(
          x,
          pl,
          "2",
          { m: ["a", "root", 1] },
          (node: Element) => {
            w(x, node, x.c.getRootProps?.(), [], { fa: 1 });
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "3",
              { m: ["span", "icon"], sl: ["icon"] },
              (node: Element) => {
                w(x, node, x.c.getIconProps?.(), []);
              },
              (pl: Place) => {
                slot(x, pl, "icon");
              },
            );
            el(
              x,
              pl,
              "5",
              { m: ["span", "title"] },
              (node: Element) => {
                w(x, node, x.c.getTitleProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "6", x.c.getTitle?.());
              },
            );
            el(
              x,
              pl,
              "7",
              { m: ["span", "kind"] },
              (node: Element) => {
                w(x, node, x.c.getKindProps?.(), []);
              },
              (pl: Place) => {
                text(x, pl, "8", x.c.getKindText?.());
              },
            );
            if (!((x.c.getHostProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden) {
              el(
                x,
                pl,
                "10",
                { m: ["span", "host"] },
                (node: Element) => {
                  w(x, node, x.c.getHostProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "11", x.c.getHost?.());
                },
              );
            } else {
              hide(x, [["span", "host"]]);
            }
            if (
              !((x.c.getNewTabProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden
            ) {
              el(
                x,
                pl,
                "13",
                { m: ["span", "newTab"] },
                (node: Element) => {
                  w(x, node, x.c.getNewTabProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "14", x.c.getNewTabText?.());
                },
              );
            } else {
              hide(x, [["span", "newTab"]]);
            }
          },
        );
        hide(x, [
          ["span", "icon"],
          ["span", "title"],
          ["span", "kind"],
          ["span", "host"],
          ["span", "newTab"],
          ["span", "icon"],
          ["span", "title"],
          ["span", "kind"],
          ["span", "host"],
          ["span", "newTab"],
        ]);
      } else {
        if ((x.c.getElement?.() as unknown) === "button") {
          el(
            x,
            pl,
            "16",
            { m: ["button", "root", 1] },
            (node: Element) => {
              w(x, node, x.c.getRootProps?.(), [], { fa: 1 });
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "17",
                { m: ["span", "icon"], sl: ["icon"] },
                (node: Element) => {
                  w(x, node, x.c.getIconProps?.(), []);
                },
                (pl: Place) => {
                  slot(x, pl, "icon");
                },
              );
              el(
                x,
                pl,
                "19",
                { m: ["span", "title"] },
                (node: Element) => {
                  w(x, node, x.c.getTitleProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "20", x.c.getTitle?.());
                },
              );
              el(
                x,
                pl,
                "21",
                { m: ["span", "kind"] },
                (node: Element) => {
                  w(x, node, x.c.getKindProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "22", x.c.getKindText?.());
                },
              );
              if (
                !((x.c.getHostProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden
              ) {
                el(
                  x,
                  pl,
                  "24",
                  { m: ["span", "host"] },
                  (node: Element) => {
                    w(x, node, x.c.getHostProps?.(), []);
                  },
                  (pl: Place) => {
                    text(x, pl, "25", x.c.getHost?.());
                  },
                );
              } else {
                hide(x, [["span", "host"]]);
              }
              if (
                !((x.c.getNewTabProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden
              ) {
                el(
                  x,
                  pl,
                  "27",
                  { m: ["span", "newTab"] },
                  (node: Element) => {
                    w(x, node, x.c.getNewTabProps?.(), []);
                  },
                  (pl: Place) => {
                    text(x, pl, "28", x.c.getNewTabText?.());
                  },
                );
              } else {
                hide(x, [["span", "newTab"]]);
              }
            },
          );
          hide(x, [
            ["span", "icon"],
            ["span", "title"],
            ["span", "kind"],
            ["span", "host"],
            ["span", "newTab"],
          ]);
        } else {
          el(
            x,
            pl,
            "29",
            { m: ["div", "root", 1] },
            (node: Element) => {
              w(x, node, x.c.getRootProps?.(), []);
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "30",
                { m: ["span", "icon"], sl: ["icon"] },
                (node: Element) => {
                  w(x, node, x.c.getIconProps?.(), []);
                },
                (pl: Place) => {
                  slot(x, pl, "icon");
                },
              );
              el(
                x,
                pl,
                "32",
                { m: ["span", "title"] },
                (node: Element) => {
                  w(x, node, x.c.getTitleProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "33", x.c.getTitle?.());
                },
              );
              el(
                x,
                pl,
                "34",
                { m: ["span", "kind"] },
                (node: Element) => {
                  w(x, node, x.c.getKindProps?.(), []);
                },
                (pl: Place) => {
                  text(x, pl, "35", x.c.getKindText?.());
                },
              );
              if (
                !((x.c.getHostProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden
              ) {
                el(
                  x,
                  pl,
                  "37",
                  { m: ["span", "host"] },
                  (node: Element) => {
                    w(x, node, x.c.getHostProps?.(), []);
                  },
                  (pl: Place) => {
                    text(x, pl, "38", x.c.getHost?.());
                  },
                );
              } else {
                hide(x, [["span", "host"]]);
              }
              if (
                !((x.c.getNewTabProps?.() as unknown as Dyn)?.attributes as unknown as Dyn)?.hidden
              ) {
                el(
                  x,
                  pl,
                  "40",
                  { m: ["span", "newTab"] },
                  (node: Element) => {
                    w(x, node, x.c.getNewTabProps?.(), []);
                  },
                  (pl: Place) => {
                    text(x, pl, "41", x.c.getNewTabText?.());
                  },
                );
              } else {
                hide(x, [["span", "newTab"]]);
              }
            },
          );
          hide(x, [
            ["span", "icon"],
            ["span", "title"],
            ["span", "kind"],
            ["span", "host"],
            ["span", "newTab"],
          ]);
        }
        hide(x, [
          ["span", "icon"],
          ["span", "title"],
          ["span", "kind"],
          ["span", "host"],
          ["span", "newTab"],
        ]);
      }
    },
    p: { id: [2], source: [80], linkTarget: [2, "_blank"], allowedProtocols: [8] },
    o: ["a", "root", 1],
    rf: [
      ["root", 0],
      ["root", 0],
      ["root", 0],
    ],
    sl: {
      icon: [
        ["span", "icon"],
        ["a", "root", 1],
      ],
    },
    pe: [
      ["span", "icon"],
      ["span", "title"],
      ["span", "kind"],
      ["span", "host"],
      ["span", "newTab"],
      ["span", "icon"],
      ["span", "title"],
      ["span", "kind"],
      ["span", "host"],
      ["span", "newTab"],
      ["span", "icon"],
      ["span", "title"],
      ["span", "kind"],
      ["span", "host"],
      ["span", "newTab"],
    ],
  },
  k: ["host", "icon", "kind", "newTab", "root", "title"],
  ctl: (x: X) =>
    createSourceCardController({
      id: x.s.id(),
      source: () => x.p("source"),
      get onOpen() {
        return ls(x, "open") ? (d?: unknown) => x.emit("open", d) : undefined;
      },
      linkTarget: x.p("linkTarget"),
      allowedProtocols: x.p("allowedProtocols"),
      strings: () => aiStringsFor(x.s.h),
      locale: () => locale(x.s.h),
      announcer: announcer(x),
      reducedMotion: () => reducedMotion(),
    } as never),
  cb: binding,
  h: hear,
};

/**
 * `<wui-source-card>`: SourceCard, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiSourceCardElement extends WuiElement<WuiSourceCardEventMap> {
  static override readonly family: Family = family;

  declare source: SourcePart;

  declare linkTarget: "_blank" | "_self";

  declare allowedProtocols: readonly string[] | undefined;
}

/** Registers `<wui-source-card>`; safe to call more than once. */
export function defineSourceCard(): void {
  define("wui-source-card", WuiSourceCardElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-source-card": WuiSourceCardElement;
  }
}
