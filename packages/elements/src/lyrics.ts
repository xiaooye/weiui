// Generated from packages/core/src/blueprint/components/lyrics.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 13613b6279c0def9
import { type LyricsController, type LyricsLine, lyricsStrings } from "@weiui/core";
import { createLyricsController } from "@weiui/core/controllers";
import { effects } from "./runtime/effects.js";
import {
  type Dyn,
  define,
  type Family,
  type Place,
  stateOf,
  WuiElement,
  w,
  type X,
} from "./runtime/element.js";
import { chevronDownIcon } from "./runtime/glyphs.js";
import { it } from "./runtime/item.js";
import { hear, ls } from "./runtime/listens.js";
import { binding } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { advance, el, hide, list, make, slot, text } from "./runtime/render.js";

/** The events `<wui-lyrics>` and its parts dispatch. */
export interface WuiLyricsEventMap extends HTMLElementEventMap {
  /**
   * Lyrics's `seek`, dispatched on its element; it bubbles. The detail is what Core reports with
   * it.
   */
  seek: CustomEvent<unknown>;
  /**
   * Lyrics's `followChange`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  followChange: CustomEvent<unknown>;
  /**
   * Lyrics's `eyeLineChange`, dispatched on its element; it bubbles. The detail is what Core
   * reports with it.
   */
  eyeLineChange: CustomEvent<unknown>;
}

/** Lyrics's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "lyrics",
  root: {
    n: "Lyrics",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), [
            "wui-lyrics",
            x.p("large") ? "wui-lyrics--lg" : undefined,
            x.c.isTimed?.() ? "wui-lyrics--timed" : undefined,
          ]);
        },
        (pl: Place) => {
          el(
            x,
            pl,
            "2",
            {
              m: ["div", "viewport"],
              q: [
                ["button", "line"],
                ["span", "word"],
                ["span", "translation"],
                ["div", "line"],
                ["span", "word"],
                ["span", "translation"],
              ],
              sl: ["default"],
              r: "viewport",
            },
            (node: Element) => {
              w(x, node, x.c.getViewportProps?.(), ["wui-lyrics__viewport"]);
            },
            (pl: Place) => {
              slot(x, pl, "default", undefined, 1);
              const each1 = (x: X, pl: Place, k: string, of: unknown): void => {
                for (const [i1, v] of list(of).entries()) {
                  const x1 = x.at(
                    new Map<string, unknown>([...(x.i ?? []), ["line", v], ["place", i1]]),
                  );
                  const k1 = JSON.stringify(
                    (it(x1, "line") as unknown as Dyn)?.id ?? it(x1, "place"),
                  );
                  if (x1.c.canSeek?.(it(x1, "line"))) {
                    el(
                      x1,
                      pl,
                      `${k}.${k1}.6`,
                      {
                        m: ["button", "line"],
                        q: [
                          ["span", "word"],
                          ["span", "translation"],
                        ],
                      },
                      (node: Element) => {
                        w(x1, node, x1.c.getLineProps?.(it(x1, "line")), ["wui-lyrics__line"]);
                      },
                      (pl: Place) => {
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.7`,
                          { m: ["span"], q: [["span", "word"]] },
                          (node: Element) => {
                            w(x1, node, undefined, ["wui-lyrics__text"]);
                          },
                          (pl: Place) => {
                            if ((it(x1, "line") as unknown as Dyn)?.words !== undefined) {
                              const each2 = (x: X, pl: Place, k: string, of: unknown): void => {
                                for (const [i2, v] of list(of).entries()) {
                                  const x2 = x.at(
                                    new Map<string, unknown>([
                                      ...(x.i ?? []),
                                      ["word", v],
                                      ["nth", i2],
                                    ]),
                                  );
                                  const k2 = JSON.stringify(
                                    (it(x2, "word") as unknown as Dyn)?.id ?? it(x2, "nth"),
                                  );
                                  el(
                                    x2,
                                    pl,
                                    `${k}.${k2}.10`,
                                    { m: ["span", "word"] },
                                    (node: Element) => {
                                      w(x2, node, x2.c.getWordProps?.(), []);
                                    },
                                    (pl: Place) => {
                                      text(
                                        x2,
                                        pl,
                                        `${k}.${k2}.11`,
                                        (it(x2, "word") as unknown as Dyn)?.text,
                                      );
                                    },
                                  );
                                }
                              };
                              each2(
                                x1,
                                pl,
                                `${k}.${k1}.9`,
                                (it(x1, "line") as unknown as Dyn)?.words,
                              );
                            } else {
                              text(
                                x1,
                                pl,
                                `${k}.${k1}.12`,
                                (it(x1, "line") as unknown as Dyn)?.text,
                              );
                              hide(x1, [["span", "word"]]);
                            }
                          },
                        );
                        if ((it(x1, "line") as unknown as Dyn)?.translation !== undefined) {
                          el(
                            x1,
                            pl,
                            `${k}.${k1}.14`,
                            { m: ["span", "translation"] },
                            (node: Element) => {
                              w(x1, node, x1.c.getTranslationProps?.(), [
                                "wui-lyrics__translation",
                              ]);
                            },
                            (pl: Place) => {
                              text(
                                x1,
                                pl,
                                `${k}.${k1}.15`,
                                (it(x1, "line") as unknown as Dyn)?.translation,
                              );
                            },
                          );
                        } else {
                          hide(x1, [["span", "translation"]]);
                        }
                      },
                    );
                    hide(x1, [
                      ["div", "line"],
                      ["span", "word"],
                      ["span", "translation"],
                    ]);
                  } else {
                    el(
                      x1,
                      pl,
                      `${k}.${k1}.16`,
                      {
                        m: ["div", "line"],
                        q: [
                          ["span", "word"],
                          ["span", "translation"],
                        ],
                      },
                      (node: Element) => {
                        w(x1, node, x1.c.getLineProps?.(it(x1, "line")), ["wui-lyrics__line"]);
                      },
                      (pl: Place) => {
                        el(
                          x1,
                          pl,
                          `${k}.${k1}.17`,
                          { m: ["span"], q: [["span", "word"]] },
                          (node: Element) => {
                            w(x1, node, undefined, ["wui-lyrics__text"]);
                          },
                          (pl: Place) => {
                            if ((it(x1, "line") as unknown as Dyn)?.words !== undefined) {
                              const each3 = (x: X, pl: Place, k: string, of: unknown): void => {
                                for (const [i3, v] of list(of).entries()) {
                                  const x3 = x.at(
                                    new Map<string, unknown>([
                                      ...(x.i ?? []),
                                      ["word", v],
                                      ["nth", i3],
                                    ]),
                                  );
                                  const k3 = JSON.stringify(
                                    (it(x3, "word") as unknown as Dyn)?.id ?? it(x3, "nth"),
                                  );
                                  el(
                                    x3,
                                    pl,
                                    `${k}.${k3}.20`,
                                    { m: ["span", "word"] },
                                    (node: Element) => {
                                      w(x3, node, x3.c.getWordProps?.(), []);
                                    },
                                    (pl: Place) => {
                                      text(
                                        x3,
                                        pl,
                                        `${k}.${k3}.21`,
                                        (it(x3, "word") as unknown as Dyn)?.text,
                                      );
                                    },
                                  );
                                }
                              };
                              each3(
                                x1,
                                pl,
                                `${k}.${k1}.19`,
                                (it(x1, "line") as unknown as Dyn)?.words,
                              );
                            } else {
                              text(
                                x1,
                                pl,
                                `${k}.${k1}.22`,
                                (it(x1, "line") as unknown as Dyn)?.text,
                              );
                              hide(x1, [["span", "word"]]);
                            }
                          },
                        );
                        if ((it(x1, "line") as unknown as Dyn)?.translation !== undefined) {
                          el(
                            x1,
                            pl,
                            `${k}.${k1}.24`,
                            { m: ["span", "translation"] },
                            (node: Element) => {
                              w(x1, node, x1.c.getTranslationProps?.(), [
                                "wui-lyrics__translation",
                              ]);
                            },
                            (pl: Place) => {
                              text(
                                x1,
                                pl,
                                `${k}.${k1}.25`,
                                (it(x1, "line") as unknown as Dyn)?.translation,
                              );
                            },
                          );
                        } else {
                          hide(x1, [["span", "translation"]]);
                        }
                      },
                    );
                    hide(x1, [
                      ["button", "line"],
                      ["span", "word"],
                      ["span", "translation"],
                    ]);
                  }
                }
              };
              each1(x, pl, "4", x.p("lines"));
            },
          );
          if (x.c.isTimed?.() && !x.c.getState?.().following) {
            el(
              x,
              pl,
              "27",
              { m: ["button", "resume"] },
              (node: Element) => {
                w(x, node, x.c.getResumeProps?.(), ["wui-lyrics__resume"]);
              },
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "28",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, [], { a: { "aria-hidden": "true" } });
                  },
                  (pl: Place) => {
                    advance(
                      pl,
                      make(x, pl, "29", () => chevronDownIcon(x.s.h.ownerDocument)),
                    );
                  },
                );
                el(x, pl, "30", { m: ["span"] }, undefined, (pl: Place) => {
                  text(x, pl, "31", lyricsStrings.resume);
                });
              },
            );
          } else {
            hide(x, [["button", "resume"]]);
          }
        },
      );
    },
    p: {
      lines: [88],
      position: [4],
      rate: [4, 0],
      trackKey: [6],
      offset: [4, 0],
      eye: [4, 0.4],
      label: [2],
      foundLine: [4],
      large: [1, false],
    },
    rf: [["viewport", ["div", "viewport"]]],
    b: [
      [
        effects,
        [
          { w: () => true, run: (x: X) => x.c.watch?.(x.ref("viewport")) },
          { f: (x: X) => x.c.getRules?.(), run: (x: X) => x.c.sync?.() },
          { f: (x: X) => x.p("foundLine"), run: (x: X) => x.c.showFound?.() },
        ],
      ],
    ],
    sl: {
      default: [
        ["div", "viewport"],
        ["div", "root", 1],
      ],
    },
    pe: [
      ["div", "viewport"],
      ["button", "line"],
      ["span", "word"],
      ["span", "translation"],
      ["div", "line"],
      ["span", "word"],
      ["span", "translation"],
      ["button", "resume"],
    ],
  },
  k: ["line", "resume", "root", "translation", "viewport", "word"],
  ctl: (x: X) =>
    createLyricsController({
      lines: () => x.p("lines"),
      position: () => x.p("position"),
      rate: () => x.p("rate"),
      trackKey: () => x.p("trackKey"),
      offset: () => x.p("offset"),
      eye: () => x.p("eye"),
      label: () => x.p("label"),
      get onSeek() {
        return ls(x, "seek") ? (d?: unknown) => x.emit("seek", d) : undefined;
      },
      onFollowChange: (d?: unknown) => x.emit("followChange", d),
      foundLine: () => x.p("foundLine"),
      get onEyeLineChange() {
        return ls(x, "eyeLineChange") ? (d?: unknown) => x.emit("eyeLineChange", d) : undefined;
      },
      locale: () => locale(x.s.h),
      strings: () => lyricsStrings,
    } as never),
  cb: binding,
  h: hear,
};

/**
 * `<wui-lyrics>`: Lyrics, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiLyricsElement extends WuiElement<WuiLyricsEventMap> {
  static override readonly family: Family = family;

  /** The lines, in the order they are sung. */
  declare lines: readonly LyricsLine[];

  /** Where the song was, in seconds, as it last started, stopped or jumped. */
  declare position: number | undefined;

  /** How fast it goes: 1 while it plays, 0 while it stands. It goes on by itself. */
  declare rate: number;

  /**
   * Which one plays: with another the clock is set anew, though it begins where the last one did.
   */
  declare trackKey: string | number | undefined;

  /** How much later than it says each line is sung, in seconds; earlier below 0. */
  declare offset: number;

  /** How far down the view the line that is sung stays, from 0 to 1. */
  declare eye: number;

  /** What it is, for a screen reader. */
  declare label: string | undefined;

  /**
   * The place of the line a reader looked for, from 0: brought to where the eye is, and marked.
   * The line that is sung is let go of.
   */
  declare foundLine: number | undefined;

  /** Larger letters, for a page of their own. */
  declare large: boolean;

  /** Core's method of this name; it does nothing until the element is on the page. */
  resume(...given: Parameters<LyricsController["resume"]>): void {
    (stateOf(this)?.c as LyricsController | undefined)?.resume(...given);
  }
}

/** Registers `<wui-lyrics>`; safe to call more than once. */
export function defineLyrics(): void {
  define("wui-lyrics", WuiLyricsElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-lyrics": WuiLyricsElement;
  }
}
