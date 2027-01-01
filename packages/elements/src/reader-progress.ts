// Generated from packages/core/src/blueprint/components/reader-progress.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 85eec83afbac405d
import { readerProgressStrings } from "@weiui/core";
import { createReaderProgressController } from "@weiui/core/controllers";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { hear, ls } from "./runtime/listens.js";
import { binding } from "./runtime/models.js";
import { locale } from "./runtime/provided.js";
import { el, hide, text } from "./runtime/render.js";

/** The events `<wui-reader-progress>` and its parts dispatch. */
export interface WuiReaderProgressEventMap extends HTMLElementEventMap {
  /**
   * `onSeek` as an event, for a page that sets no property: dispatched on its element each time
   * ReaderProgress hands a value over, before the `onSeek` set (if any) is called, with the value
   * as the detail; it bubbles.
   */
  "seek-share": CustomEvent<{ value: number }>;
  /**
   * `onPull` as an event, for a page that sets no property: dispatched on its element each time
   * ReaderProgress hands a value over, before the `onPull` set (if any) is called, with the value
   * as the detail; it bubbles.
   */
  "pull-share": CustomEvent<{ value: number | undefined }>;
}

/** ReaderProgress's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "reader-progress",
  root: {
    n: "ReaderProgress",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { m: ["div", "root", 1] },
        (node: Element) => {
          w(x, node, x.c.getRootProps?.(), [
            "wui-reader-progress",
            x.p("quiet") ? "wui-reader-progress--quiet" : undefined,
          ]);
        },
        (pl: Place) => {
          if (!x.p("quiet")) {
            el(
              x,
              pl,
              "3",
              { m: ["div"] },
              (node: Element) => {
                w(x, node, undefined, ["wui-reader-progress__words"]);
              },
              (pl: Place) => {
                el(
                  x,
                  pl,
                  "4",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-reader-progress__chapter"]);
                  },
                  (pl: Place) => {
                    if (x.c.getPulledText?.() !== undefined) {
                      text(x, pl, "6", x.c.getPulledText?.());
                    } else {
                      text(x, pl, "7", x.p("chapter"));
                    }
                  },
                );
                if (x.p("remaining") !== undefined) {
                  el(
                    x,
                    pl,
                    "9",
                    { m: ["span"] },
                    (node: Element) => {
                      w(x, node, undefined, ["wui-reader-progress__remaining"]);
                    },
                    (pl: Place) => {
                      text(x, pl, "10", x.p("remaining"));
                    },
                  );
                } else {
                }
                el(
                  x,
                  pl,
                  "11",
                  { m: ["span"] },
                  (node: Element) => {
                    w(x, node, undefined, ["wui-reader-progress__share"]);
                  },
                  (pl: Place) => {
                    text(x, pl, "12", x.c.getText?.());
                  },
                );
              },
            );
          } else {
          }
          if (x.c.canSeek?.()) {
            el(x, pl, "14", { m: ["input", "line"] }, (node: Element) => {
              w(x, node, x.c.getLineProps?.(), ["wui-reader-progress__line"]);
            });
            hide(x, [["div", "line"]]);
          } else {
            el(x, pl, "15", { m: ["div", "line"] }, (node: Element) => {
              w(x, node, x.c.getLineProps?.(), ["wui-reader-progress__line"]);
            });
            hide(x, [["input", "line"]]);
          }
        },
      );
    },
    p: {
      value: [4],
      formatValue: [16],
      onSeek: [16],
      onPull: [16],
      step: [4, 0.001],
      chapter: [2],
      remaining: [2],
      quiet: [1, false],
    },
  },
  k: ["line", "root"],
  ctl: (x: X) =>
    createReaderProgressController({
      value: () => x.p("value"),
      get formatValue() {
        return x.p("formatValue");
      },
      get onSeek() {
        const given = x.p("onSeek") as ((...args: unknown[]) => unknown) | undefined;
        if (given === undefined && !ls(x, "seek-share")) return undefined;
        return (value: unknown) => {
          x.emit("seek-share", { value });
          return given?.(value);
        };
      },
      get onPull() {
        const given = x.p("onPull") as ((...args: unknown[]) => unknown) | undefined;
        return (value: unknown) => {
          x.emit("pull-share", { value });
          return given?.(value);
        };
      },
      step: () => x.p("step"),
      locale: () => locale(x.s.h),
      strings: () => readerProgressStrings,
    } as never),
  cb: binding,
  h: hear,
};

/**
 * `<wui-reader-progress>`: ReaderProgress, upgraded in place from the HTML a consumer writes (see
 * the README's reference).
 */
export class WuiReaderProgressElement extends WuiElement<WuiReaderProgressEventMap> {
  static override readonly family: Family = family;

  /** How far of all the reader is, 0 to 1. */
  declare value: number;

  /** What stands at a share of all: the name of its chapter. */
  declare formatValue: ((value: number) => string) | undefined;

  /** The line was let go at a share of all. Without it, it cannot be pulled. */
  declare onSeek: ((value: number) => void) | undefined;

  /** Called with where it is pulled to, and with nothing once it is let go. */
  declare onPull: ((value: number | undefined) => void) | undefined;

  /** The least it is moved by, as a share of all: a chapter of two thousand is 0.0005. */
  declare step: number;

  /** Which chapter it is. */
  declare chapter: string | undefined;

  /** What is left, in words ("12 minutes left in this chapter"). */
  declare remaining: string | undefined;

  /** Only the thread is left: while the reader reads undisturbed. */
  declare quiet: boolean;
}

/** Registers `<wui-reader-progress>`; safe to call more than once. */
export function defineReaderProgress(): void {
  define("wui-reader-progress", WuiReaderProgressElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-reader-progress": WuiReaderProgressElement;
  }
}
