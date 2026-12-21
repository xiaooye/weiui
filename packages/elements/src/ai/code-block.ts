// Generated from packages/core/src/blueprint/components/ai/code-block.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated a393129c5bf132e3
import { createCodeBlockController, type HighlightToken } from "@weiui/core/ai";
import { announcer } from "../runtime/ai.js";
import { aiStringsFor } from "../runtime/ai-strings.js";
import { checks } from "../runtime/checks.js";
import { dispose } from "../runtime/dispose.js";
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
import { math } from "../runtime/expr.js";
import { it } from "../runtime/item.js";
import { hear, ls } from "../runtime/listens.js";
import { measure } from "../runtime/measure.js";
import { binding, ch, ov } from "../runtime/models.js";
import { part } from "../runtime/nest.js";
import { discover } from "../runtime/parts.js";
import { locale, reducedMotion } from "../runtime/provided.js";
import { el, hide, list, lit, slot, slotted, text } from "../runtime/render.js";

/** The events `<wui-code-block>` and its parts dispatch. */
export interface WuiCodeBlockEventMap extends Omit<HTMLElementEventMap, "copy"> {
  /** The wrap a user asked for. Cancelable: preventing it keeps the wrap as it was. */
  "wrap-change": CustomEvent<boolean>;
  /**
   * CodeBlock's `copy`, dispatched on its element; it bubbles. The detail is what Core reports
   * with it.
   */
  copy: CustomEvent<unknown>;
}

/** CodeBlock's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "code-block",
  root: {
    n: "CodeBlock",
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
          slot(x, pl, "default", (pl: Place) => {
            part(x, pl, "3", "div", "header", {}, (pl: Place) => {
              part(x, pl, "4", "span", "language", {});
              part(x, pl, "5", "button", "copy", {});
              part(x, pl, "6", "button", "wrap", {});
            });
            part(x, pl, "7", "pre", "code", {});
          });
        },
      );
    },
    p: {
      id: [2],
      code: [2],
      language: [2],
      streaming: [1, false],
      defaultWrap: [1, false, undefined, "wrap"],
      highlight: [16],
      copyText: [16],
      copiedDuration: [4, 2000],
    },
    b: [[dispose, "dispose"]],
    sl: { default: [["div", "root", 1]] },
  },
  parts: {
    header: {
      n: "CodeBlockHeader",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "8",
          { m: ["div", "header", 1] },
          (node: Element) => {
            w(x, node, x.c.getHeaderProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", undefined, 1);
          },
        );
      },
      sl: { default: [["div", "header", 1]] },
    },
    language: {
      n: "CodeBlockLanguage",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "10",
          { m: ["span", "language", 1] },
          (node: Element) => {
            w(x, node, x.c.getLanguageProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "12", x.c.getLanguage?.());
            });
          },
        );
      },
      when: (x: X) => slotted(x, "default") || x.c.getLanguage?.() !== undefined,
      sl: { default: [["span", "language", 1]] },
    },
    copy: {
      n: "CodeBlockCopy",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "13",
          { m: ["button", "copy", 1] },
          (node: Element) => {
            w(x, node, x.c.getCopyProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "15", x.c.getCopyLabel?.());
            });
          },
        );
      },
      b: [[checks, { c: { name: "CodeBlockCopy", visible: "CodeBlockCopy" } }]],
      sl: { default: [["button", "copy", 1]] },
    },
    wrap: {
      n: "CodeBlockWrap",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "16",
          { m: ["button", "wrap", 1] },
          (node: Element) => {
            w(x, node, x.c.getWrapProps?.(), []);
          },
          (pl: Place) => {
            slot(x, pl, "default", (pl: Place) => {
              text(x, pl, "18", (aiStringsFor(x.s.h) as unknown as Dyn)?.["codeBlock.wrap"]);
            });
          },
        );
      },
      b: [[checks, { c: { name: "CodeBlockWrap", visible: "CodeBlockWrap" } }]],
      sl: { default: [["button", "wrap", 1]] },
    },
    code: {
      n: "CodeBlockCode",
      r: (x: X, pl: Place) => {
        el(
          x,
          pl,
          "19",
          { m: ["pre", "code", 1] },
          (node: Element) => {
            w(
              x,
              node,
              x.c.getCodeProps?.(
                (attr(x, "aria-label") ?? attr(x, "aria-label", 1)) !== undefined ||
                  (attr(x, "aria-labelledby") ??
                    (attr(x, "aria-label") !== undefined
                      ? undefined
                      : attr(x, "aria-labelledby", 1))) !== undefined,
              ),
              [],
              {
                d: {
                  "aria-label": attr(x, "aria-label") ?? attr(x, "aria-label", 1),
                  "aria-labelledby":
                    attr(x, "aria-labelledby") ??
                    (attr(x, "aria-label") !== undefined
                      ? undefined
                      : attr(x, "aria-labelledby", 1)),
                  "aria-describedby": attr(x, "aria-describedby") ?? attr(x, "aria-describedby", 1),
                },
              },
            );
          },
          (pl: Place) => {
            el(
              x,
              pl,
              "20",
              {
                m: ["code"],
                q: [
                  ["span", "line"],
                  ["span", "token"],
                ],
              },
              undefined,
              (pl: Place) => {
                const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                  for (const [i1, v] of list(of).entries()) {
                    const x1 = x.at(
                      new Map<string, unknown>([...(x.i ?? []), ["line", v], ["at", i1]]),
                    );
                    const k1 = JSON.stringify((it(x1, "line") as unknown as Dyn)?.key);
                    el(
                      x1,
                      pl,
                      `${k}.${k1}.22`,
                      { m: ["span", "line"], q: [["span", "token"]] },
                      (node: Element) => {
                        w(x1, node, x1.c.getLineProps?.(it(x1, "at")), []);
                      },
                      (pl: Place) => {
                        if ((it(x1, "line") as unknown as Dyn)?.tokens !== undefined) {
                          const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                            for (const v of list(of)) {
                              const x2 = x.at(
                                new Map<string, unknown>([...(x.i ?? []), ["token", v]]),
                              );
                              const k2 = JSON.stringify((it(x2, "token") as unknown as Dyn)?.key);
                              el(
                                x2,
                                pl,
                                `${k}.${k2}.25`,
                                { m: ["span", "token"] },
                                (node: Element) => {
                                  w(x2, node, x2.c.getTokenProps?.(it(x2, "token")), []);
                                },
                                (pl: Place) => {
                                  text(
                                    x2,
                                    pl,
                                    `${k}.${k2}.26`,
                                    (it(x2, "token") as unknown as Dyn)?.text,
                                  );
                                },
                              );
                            }
                          };
                          each2(
                            x1,
                            pl,
                            `${k}.${k1}.24`,
                            (it(x1, "line") as unknown as Dyn)?.tokens,
                          );
                        } else {
                          text(x1, pl, `${k}.${k1}.27`, (it(x1, "line") as unknown as Dyn)?.text);
                          hide(x1, [["span", "token"]]);
                        }
                      },
                    );
                    if (
                      math(
                        "\u003c",
                        it(x1, "at"),
                        math("-", (x1.c.getLines?.() as unknown as Dyn)?.length, 1),
                      )
                    ) {
                      lit(x1, pl, `${k}.${k1}.29`, "\n");
                    } else {
                    }
                  }
                };
                each1(x, pl, "21", x.c.getLines?.());
              },
            );
          },
        );
      },
      rf: [["code", 0]],
      b: [[measure, { r: "overflow", i: "measured", z: 1 }]],
    },
  },
  k: ["code", "copy", "header", "language", "line", "root", "token", "wrap"],
  models: { wrap: [1, "wrap-change", (x: X) => x.c.getState?.().wrap, "defaultWrap"] },
  ctl: (x: X) =>
    createCodeBlockController({
      id: x.s.id(),
      code: () => x.p("code"),
      language: () => x.p("language"),
      streaming: () => x.p("streaming"),
      wrap: () => ov(x.s, "wrap"),
      defaultWrap: x.p("defaultWrap"),
      onWrapChange: (v: unknown) => ch(x.s, undefined, "wrap", v),
      get highlight() {
        return x.p("highlight");
      },
      get copyText() {
        return x.p("copyText");
      },
      copiedDuration: x.p("copiedDuration"),
      get onCopy() {
        return ls(x, "copy") ? (d?: unknown) => x.emit("copy", d) : undefined;
      },
      strings: () => aiStringsFor(x.s.h),
      locale: () => locale(x.s.h),
      announcer: announcer(x),
      reducedMotion: () => reducedMotion(),
    } as never),
  pd: discover,
  cb: binding,
  h: hear,
  names: ["aria-describedby", "aria-label", "aria-labelledby"],
};

/**
 * `<wui-code-block>`: CodeBlock, upgraded in place from the HTML a consumer writes (see the
 * README's reference).
 */
export class WuiCodeBlockElement extends WuiElement<WuiCodeBlockEventMap> {
  static override readonly family: Family = family;

  declare code: string;

  /** Kept only when it matches `[A-Za-z0-9+#._-]{1,32}`. */
  declare language: string | undefined;

  /** Whether more code is coming. */
  declare streaming: boolean;

  /**
   * An outside highlighter: one token array per line. Called once streaming has ended, and again
   * when the code changes after that; synchronous, so the server renders highlighted code.
   */
  declare highlight:
    | ((code: string, language: string | undefined) => readonly (readonly HighlightToken[])[])
    | undefined;

  /** Writes the code to the clipboard; one that returns nothing has finished. */
  declare copyText: ((text: string) => Promise<void> | void) | undefined;

  /** How long Copy says "Copied", in milliseconds. */
  declare copiedDuration: number;

  /**
   * The wrap now: setting it changes it without an event. Its attribute `wrap` is where it starts
   * (the wrap at first, while it holds its own state).
   */
  declare wrap: boolean;
}

/** Registers `<wui-code-block>`; safe to call more than once. */
export function defineCodeBlock(): void {
  define("wui-code-block", WuiCodeBlockElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-code-block": WuiCodeBlockElement;
  }
}
