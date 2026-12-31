// Generated from packages/core/src/blueprint/components/prose.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 3ff77ed5a2e3fdfa
import {
  cssLength,
  type ProsePhrase,
  type ProseSize,
  proseFontSize,
  proseStrings,
} from "@weiui/core";
import { createProseController } from "@weiui/core/controllers";
import { dispose } from "./runtime/dispose.js";
import { effects } from "./runtime/effects.js";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { hear, ls } from "./runtime/listens.js";
import { binding } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, slot, slotted, unslot } from "./runtime/render.js";

/** The events `<wui-prose>` and its parts dispatch. */
export interface WuiProseEventMap extends HTMLElementEventMap {
  /**
   * `onPhrase` as an event, for a page that sets no property: dispatched on its element each time
   * Prose hands a index over, before the `onPhrase` set (if any) is called, with the index and
   * the fields of its phrase as the detail; it bubbles.
   */
  "phrase-press": CustomEvent<{ index: number } & ProsePhrase>;
}

/** Prose's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "prose",
  root: {
    n: "Prose",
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
            x.c.getRootProps?.(),
            [
              "wui-prose",
              (x.p("size") as unknown) === "base" ? "wui-prose--base" : undefined,
              (x.p("size") as unknown) === "xl" ? "wui-prose--xl" : undefined,
              x.p("indent") ? "wui-prose--indent" : undefined,
              (x.p("wrap") as unknown) === "anywhere" ? "wui-wrap-anywhere" : undefined,
              (x.p("wrap") as unknown) === "pre-wrap" ? "wui-wrap-pre" : undefined,
              x.p("measure") !== undefined ? "wui-prose--measure" : undefined,
              x.p("fontFamily") !== undefined
                ? x.p("fontFamily") === undefined || x.p("fontFamily") === null
                  ? undefined
                  : `wui-prose--font-${x.p("fontFamily")}`
                : undefined,
              x.p("leading") !== undefined
                ? x.p("leading") === undefined || x.p("leading") === null
                  ? undefined
                  : `wui-prose--leading-${x.p("leading")}`
                : undefined,
            ],
            {
              s: {
                "--wui-prose-size": proseFontSize(x.p("size") as never),
                "--wui-prose-measure": cssLength(x.p("measure") as never),
              },
            },
          );
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
          if (slotted(x, "selection") && x.c.isSelectionShown?.()) {
            el(
              x,
              pl,
              "4",
              { m: ["div", "selection"], sl: ["selection"] },
              (node: Element) => {
                w(x, node, x.c.getSelectionProps?.(), ["wui-prose__selection"]);
              },
              (pl: Place) => {
                slot(x, pl, "selection");
              },
            );
          } else {
            hide(x, [["div", "selection"]]);
            unslot(x, ["selection"]);
          }
        },
      );
    },
    p: {
      mark: [16],
      phrases: [24],
      onPhrase: [16],
      wrap: [2],
      fontFamily: [2],
      leading: [2],
      size: [6, "base"],
      measure: [6],
      indent: [1, false],
    },
    rf: [["element", 0]],
    b: [
      [dispose, "clearMark"],
      [
        effects,
        [
          { f: (x: X) => x.c.getMark?.(), run: (x: X) => x.c.drawMark?.(x.n.o) },
          { w: (x: X) => slotted(x, "selection"), run: (x: X) => x.c.watchSelection?.(x.n.o) },
        ],
      ],
    ],
    sl: {
      default: [["div", "root", 1]],
      selection: [
        ["div", "selection"],
        ["div", "root", 1],
      ],
    },
    pe: [["div", "selection"]],
  },
  k: ["root", "selection"],
  ctl: (x: X) =>
    createProseController({
      mark: () => x.p("mark"),
      phrases: () => x.p("phrases"),
      get onPhrase() {
        const given = x.p("onPhrase") as ((...args: unknown[]) => unknown) | undefined;
        if (given === undefined && !ls(x, "phrase-press")) return undefined;
        return (index: unknown, phrase: unknown) => {
          x.emit("phrase-press", { index, ...(phrase as object) });
          return given?.(index, phrase);
        };
      },
      locale: () => locale(x.s.h),
      strings: () => proseStrings,
    } as never),
  cb: binding,
  h: hear,
};

/**
 * `<wui-prose>`: Prose, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiProseElement extends WuiElement<WuiProseEventMap> {
  static override readonly family: Family = family;

  /**
   * The words to mark, as the sentence being read aloud: `from` one character up to another,
   * counted through the article's text, where a paragraph follows another with nothing between.
   */
  declare mark: ProsePhrase | undefined;

  /**
   * Its phrases, counted as `mark` is, for one that comes with them: `onPhrase` then tells the
   * place in this list. Without them, each sentence of a block is one.
   */
  declare phrases: readonly ProsePhrase[] | undefined;

  /**
   * Called when a phrase is pressed, with which it is, from 0, and where: not for a press on a
   * link or a control in it, nor for one that selects words or lets go of them. The keyboard has
   * no part in it: give those who use one a button that does the same.
   */
  declare onPhrase: ((index: number, phrase: ProsePhrase) => void) | undefined;

  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
   * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
   */
  declare wrap: "anywhere" | "pre-wrap" | undefined;

  /** Font family for the article. Unset: inherit the surrounding typeface. */
  declare fontFamily: "sans" | "serif" | "mono" | "display" | undefined;

  /** Line height from the type scale. Unset: follow size and indent. */
  declare leading: "tight" | "snug" | "normal" | "relaxed" | "loose" | undefined;

  /**
   * How big its words are, and what goes with that: `base` for a post, `lg` for an article, `xl`
   * for a book, or a number of pixels its reader picked, which grows with the browser's own text
   * size.
   */
  declare size: ProseSize;

  /**
   * The widest its lines may be, as a CSS length (`36em` is 36 Chinese characters) or a number of
   * pixels; it then stands in the middle. Unset: as wide as what it is in.
   */
  declare measure: string | number | undefined;

  /**
   * Set as a book: each paragraph begins two characters in and follows the last with no room
   * between, its lines even at both edges.
   */
  declare indent: boolean;
}

/** Registers `<wui-prose>`; safe to call more than once. */
export function defineProse(): void {
  define("wui-prose", WuiProseElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-prose": WuiProseElement;
  }
}
