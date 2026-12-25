// Generated from packages/core/src/blueprint/components/app-shell-notice.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 671cb4b29265ea30
import { createAppShellNoticeController } from "@weiui/core/controllers";
import { ctx } from "./runtime/context.js";
import { dispose } from "./runtime/dispose.js";
import { effects } from "./runtime/effects.js";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { hosted } from "./runtime/hosted.js";
import { binding } from "./runtime/models.js";
import { el, hide, text } from "./runtime/render.js";

/** The events `<wui-app-shell-notice>` and its parts dispatch. */
export interface WuiAppShellNoticeEventMap extends HTMLElementEventMap {
  /**
   * AppShellNotice's `action`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  action: CustomEvent<unknown>;
  /**
   * AppShellNotice's `hold`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  hold: CustomEvent<unknown>;
}

/** AppShellNotice's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "app-shell-notice",
  root: {
    n: "AppShellNotice",
    r: (x: X, pl: Place) => {
      hosted(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), ["wui-app-shell-notice"]);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            {
              m: ["div", "body"],
              q: [
                ["span", "words"],
                ["button", "action"],
              ],
            },
            (node: Element) => {
              w(x, node, x.c.getBodyProps?.(), ["wui-app-shell-notice__body"]);
            },
            (pl: Place) => {
              el(x, pl, "3", { m: ["span", "words"], r: "words" }, (node: Element) => {
                w(x, node, x.c.getWordsProps?.(), []);
              });
              if (x.c.getAction?.() !== undefined) {
                el(
                  x,
                  pl,
                  "5",
                  { m: ["button", "action"] },
                  (node: Element) => {
                    w(x, node, x.c.getActionProps?.(), ["wui-app-shell-notice__action"]);
                  },
                  (pl: Place) => {
                    text(x, pl, "6", x.c.getAction?.());
                  },
                );
              } else {
                hide(x, [["button", "action"]]);
              }
            },
          );
        },
      );
    },
    p: { open: [1, false], label: [2], action: [2], urgent: [1, false], above: [24] },
    rf: [
      ["element", 0],
      ["words", ["span", "words"]],
    ],
    b: [
      [dispose, "release"],
      [
        effects,
        [
          {
            f: (x: X) => [x.p("open"), x.p("label"), x.p("action"), x.p("urgent"), x.p("above")],
            run: (x: X) => x.c.update?.(x.n.o, x.ref("words"), ctx(x, "wui-app-shell")),
          },
          { a: 1, run: (x: X) => x.c.update?.(x.n.o, x.ref("words"), ctx(x, "wui-app-shell")) },
        ],
      ],
    ],
  },
  k: ["action", "body", "root", "words"],
  ctl: (x: X) =>
    createAppShellNoticeController({
      open: () => x.p("open"),
      label: () => x.p("label"),
      action: () => x.p("action"),
      urgent: () => x.p("urgent"),
      above: () => x.p("above"),
      onAction: (d?: unknown) => x.emit("action", d),
      onHold: (d?: unknown) => x.emit("hold", d),
    } as never),
  cb: binding,
};

/**
 * `<wui-app-shell-notice>`: AppShellNotice, upgraded in place from the HTML a consumer writes
 * (see the README's reference).
 */
export class WuiAppShellNoticeElement extends WuiElement<WuiAppShellNoticeEventMap> {
  static override readonly family: Family = family;

  /** Whether it says something. */
  declare open: boolean;

  /** What it says. */
  declare label: string | undefined;

  /** What can be done about it, as a button after the words: "Undo". */
  declare action: string | undefined;

  /** Has a screen reader say it at once, over what it is reading: something was not saved. */
  declare urgent: boolean;

  /**
   * What floats over the page at that edge, such as a small window that goes on playing: the line
   * stands above one it would cover.
   */
  declare above: readonly Element[] | undefined;
}

/** Registers `<wui-app-shell-notice>`; safe to call more than once. */
export function defineAppShellNotice(): void {
  define("wui-app-shell-notice", WuiAppShellNoticeElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-app-shell-notice": WuiAppShellNoticeElement;
  }
}
