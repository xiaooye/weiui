// Generated from packages/core/src/blueprint/components/toast.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 5a761c7252864cfc
import { toastStrings, toastWords } from "@weiui/core";
import { createToastController } from "@weiui/core/controllers";
import { active } from "./runtime/active.js";
import { checks } from "./runtime/checks.js";
import { ctx } from "./runtime/context.js";
import { effects } from "./runtime/effects.js";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { method } from "./runtime/expr.js";
import { binding } from "./runtime/models.js";
import { locale, reducedMotion } from "./runtime/provided.js";
import { el, hide, lit, slot, slotted, text } from "./runtime/render.js";

/** The events `<wui-toast>` and its parts dispatch. */
export interface WuiToastEventMap extends HTMLElementEventMap {
  /**
   * Toast's `dismiss`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  dismiss: CustomEvent<unknown>;
  /**
   * Toast's `action`, dispatched on its element; it bubbles. The detail is what Core reports with
   * it.
   */
  action: CustomEvent<unknown>;
}

/** Toast's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "toast",
  root: {
    n: "Toast",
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
            x.c.getRootProps?.({
              index: x.p("index"),
              total: x.p("total"),
              expanded: x.p("expanded"),
            }),
            [
              "wui-toast",
              x.p("variant") === undefined || x.p("variant") === null
                ? undefined
                : `wui-toast--${x.p("variant")}`,
            ],
          );
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            {
              m: ["div", "content"],
              q: [
                ["div", "title"],
                ["div", "description"],
              ],
              sl: ["title", "description"],
            },
            (node: Element) => {
              w(x, node, x.c.getContentProps?.(), ["wui-toast__content"]);
            },
            (pl: Place) => {
              el(
                x,
                pl,
                "3",
                { m: ["div", "title"], sl: ["title"] },
                (node: Element) => {
                  w(x, node, x.c.getTitleProps?.(), ["wui-toast__title"]);
                },
                (pl: Place) => {
                  slot(x, pl, "title", (pl: Place) => {
                    text(x, pl, "5", x.p("title"));
                  });
                },
              );
              if (x.p("description") !== undefined || slotted(x, "description")) {
                el(
                  x,
                  pl,
                  "7",
                  { m: ["div", "description"], sl: ["description"] },
                  (node: Element) => {
                    w(x, node, x.c.getDescriptionProps?.(), ["wui-toast__description"]);
                  },
                  (pl: Place) => {
                    slot(x, pl, "description", (pl: Place) => {
                      text(x, pl, "9", x.p("description"));
                    });
                  },
                );
              } else {
                hide(x, [["div", "description"]]);
              }
            },
          );
          if (x.p("actionLabel") !== undefined) {
            el(
              x,
              pl,
              "11",
              { m: ["button", "action"] },
              (node: Element) => {
                w(
                  x,
                  node,
                  x.c.getActionProps?.((d?: unknown) => x.emit("action", d)),
                  ["wui-toast__action"],
                );
              },
              (pl: Place) => {
                text(x, pl, "12", x.p("actionLabel"));
              },
            );
          } else {
            hide(x, [["button", "action"]]);
          }
          el(
            x,
            pl,
            "13",
            { m: ["button", "close"] },
            (node: Element) => {
              w(x, node, x.c.getCloseProps?.(), ["wui-toast__close"]);
            },
            (pl: Place) => {
              lit(x, pl, "14", "×");
            },
          );
        },
      );
    },
    p: {
      duration: [4, 0],
      variant: [2, "default"],
      title: [2, undefined, ["div", "title"]],
      description: [2, undefined, ["div", "description"]],
      actionLabel: [2, undefined, ["button", "action"]],
      index: [4, 0],
      total: [4, 1],
      expanded: [1, false],
    },
    rf: [["element", 0]],
    b: [
      [active, { w: () => true, a: "start", z: "stop" }],
      [
        effects,
        [
          {
            w: (x: X) =>
              !(
                (x.p("variant") as unknown) === "destructive" ||
                (x.p("variant") as unknown) === "warning"
              ),
            run: (x: X) => method(ctx(x, "wui-toaster"), "announce", toastWords(x.n.o as never)),
          },
        ],
      ],
      [checks, { c: { timing: "Toast" } }],
    ],
    sl: {
      title: [
        ["div", "title"],
        ["div", "content"],
        ["div", "root", 1],
      ],
      description: [
        ["div", "description"],
        ["div", "content"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["div", "content"],
      ["div", "title"],
      ["div", "description"],
      ["button", "action"],
      ["button", "close"],
    ],
  },
  k: ["action", "close", "content", "description", "root", "title"],
  al: { title: "toastTitle" },
  ctl: (x: X) =>
    createToastController({
      duration: () => x.p("duration"),
      onDismiss: (d?: unknown) => x.emit("dismiss", d),
      urgent: () =>
        (x.p("variant") as unknown) === "destructive" || (x.p("variant") as unknown) === "warning",
      reducedMotion: () => reducedMotion(),
      locale: () => locale(x.s.h),
      strings: () => toastStrings,
    } as never),
  cb: binding,
};

/**
 * `<wui-toast>`: Toast, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiToastElement extends WuiElement<WuiToastEventMap> {
  static override readonly family: Family = family;

  /** How long it stays once shown, in milliseconds; 0 or less stays until dismissed. */
  declare duration: number;

  /** How it looks; a destructive or a warning toast is urgent, an alert. */
  declare variant: "default" | "success" | "destructive" | "warning" | "loading";

  /** Its title; the `title` slot can stand in for it. */
  declare toastTitle: string | undefined;

  /** Its description; the `description` slot can stand in for it. */
  declare description: string | undefined;

  /** The label of its action button, shown while given: `action` runs it. */
  declare actionLabel: string | undefined;

  /** Its place in the stack, oldest first. */
  declare index: number;

  /** How many toasts the stack holds. */
  declare total: number;

  /** Whether the stack is spread out. */
  declare expanded: boolean;
}

/** Registers `<wui-toast>`; safe to call more than once. */
export function defineToast(): void {
  define("wui-toast", WuiToastElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-toast": WuiToastElement;
  }
}
