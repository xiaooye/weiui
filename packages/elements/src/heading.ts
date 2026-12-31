// Generated from packages/core/src/blueprint/components/heading.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated f23c7466573defc2
import { atSize, atSizes, type HeadingAt, semanticPart } from "@weiui/core";
import { define, type Family, type Place, WuiElement, w, type X } from "./runtime/element.js";
import { el, slot } from "./runtime/render.js";

/** The events `<wui-heading>` and its parts dispatch. */
export interface WuiHeadingEventMap extends HTMLElementEventMap {}

/** Heading's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "heading",
  root: {
    n: "Heading",
    r: (x: X, pl: Place) => {
      el(
        x,
        pl,
        "1",
        { t: (x: X) => `h${x.p("level") ?? ""}`, m: ["h{level}", undefined, 1] },
        (node: Element) => {
          w(
            x,
            node,
            { attributes: semanticPart("heading", "root", {} as never) },
            [
              "wui-heading",
              !(x.p("size") !== undefined)
                ? x.p("level") === undefined || x.p("level") === null
                  ? undefined
                  : `wui-heading--${x.p("level")}`
                : undefined,
              x.p("size") === undefined || x.p("size") === null
                ? undefined
                : `wui-heading--${x.p("size")}`,
              x.p("lines") !== undefined ? "wui-lines" : undefined,
              (x.p("wrap") as unknown) === "anywhere" ? "wui-wrap-anywhere" : undefined,
              (x.p("wrap") as unknown) === "pre-wrap" ? "wui-wrap-pre" : undefined,
              (x.p("align") as unknown) === "start" ? "wui-text-start" : undefined,
              (x.p("align") as unknown) === "center" ? "wui-text-center" : undefined,
              (x.p("align") as unknown) === "end" ? "wui-text-end" : undefined,
            ],
            {
              a: { "data-at": atSizes(x.p("at") as never) },
              s: {
                "--wui-lines": x.p("lines"),
                "font-size": atSize(
                  x.p("at") as never,
                  (x.p("size") ?? x.p("level")) as never,
                  "--wui-heading-size" as never,
                ),
                "font-weight": atSize(
                  x.p("at") as never,
                  (x.p("size") ?? x.p("level")) as never,
                  "--wui-heading-weight" as never,
                ),
              },
              fa: 1,
            },
          );
        },
        (pl: Place) => {
          slot(x, pl, "default", undefined, 1);
        },
      );
    },
    p: { level: [4, 2], size: [6], at: [16], lines: [4], wrap: [2], align: [2] },
    o: ["h{level}", undefined, 1],
    sl: { default: [["h{level}", undefined, 1]] },
  },
  k: [],
};

/**
 * `<wui-heading>`: Heading, upgraded in place from the HTML a consumer writes (see the README's
 * reference).
 */
export class WuiHeadingElement extends WuiElement<WuiHeadingEventMap> {
  static override readonly family: Family = family;

  /** Its level in the page's outline. */
  declare level: 1 | 2 | 3 | 4 | 5 | 6;

  /**
   * The level it looks like, where its place in the outline asks for another size. Default: its
   * `level`. `display` is larger than any of them, for the first words of a page.
   */
  declare size: 2 | 3 | 4 | 5 | "display" | undefined;

  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
   * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
   * leaves unset comes from the next smaller one, then from the component's own props. It may set
   * `size`.
   */
  declare at: HeadingAt | undefined;

  /**
   * The most lines it shows. What does not fit ends in an ellipsis; a screen reader, a search of
   * the page and a copy still have all of it.
   */
  declare lines: number | undefined;

  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
   * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words.
   */
  declare wrap: "anywhere" | "pre-wrap" | undefined;

  /** The side its lines are set on, in the direction of the text. */
  declare align: "start" | "center" | "end" | undefined;
}

/** Registers `<wui-heading>`; safe to call more than once. */
export function defineHeading(): void {
  define("wui-heading", WuiHeadingElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-heading": WuiHeadingElement;
  }
}
