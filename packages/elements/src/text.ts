// Generated from packages/core/src/blueprint/components/text.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated f67bef9b0e832f35
import { spacingInset } from "@weiui/core";
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** Text's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "text",
  k: [],
  p: {
    size: [2, "base"],
    color: [2, "foreground"],
    weight: [2],
    leading: [2],
    numeric: [1],
    strike: [1],
    padding: [4],
    lines: [4],
    wrap: [2],
    align: [2],
    textFocus: [1, null],
    as: [2, "p"],
  },
  o: ["(p|span|div)", "as"],
  r: (node: HTMLElement, host: WuiTextElement) => {
    put(
      node,
      [
        "wui-text",
        host.size === undefined ? undefined : `wui-text--${host.size}`,
        host.weight === undefined ? undefined : `wui-text--weight-${host.weight}`,
        !((host.color as unknown) === "foreground")
          ? host.color === undefined
            ? undefined
            : `wui-text--${host.color}`
          : undefined,
        host.leading === undefined ? undefined : `wui-text--leading-${host.leading}`,
        host.numeric ? "wui-text--numeric" : undefined,
        host.strike ? "wui-text--strike" : undefined,
        host.textFocus !== undefined ? "wui-text--turn" : undefined,
        (host.textFocus as unknown) === false ? "wui-text--waiting" : undefined,
        host.lines !== undefined ? "wui-lines" : undefined,
        (host.wrap as unknown) === "anywhere" ? "wui-wrap-anywhere" : undefined,
        (host.wrap as unknown) === "pre-wrap" ? "wui-wrap-pre" : undefined,
        (host.align as unknown) === "start" ? "wui-text-start" : undefined,
        (host.align as unknown) === "center" ? "wui-text-center" : undefined,
        (host.align as unknown) === "end" ? "wui-text-end" : undefined,
      ],
      { "data-wui-component": "text", "data-part": "root" },
      {},
      { "--wui-lines": host.lines, padding: spacingInset(host.padding) },
    );
  },
};

/**
 * `<wui-text>`: Text. Its root is the `<p>`, `<span>`, `<div>` the consumer writes in the
 * element; the element writes the component's classes and attributes on it, and makes no node of
 * its own.
 */
export class WuiTextElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /** Its size on the type scale. The `size` attribute. Default: "base". */
  declare size: "xs" | "sm" | "base" | "lg" | "xl" | "2xl" | "4xl";

  /** Its colour token. The `color` attribute. Default: "foreground". */
  declare color: "foreground" | "muted" | "primary" | "destructive" | "success" | "warning";

  /** Its weight. The `weight` attribute. */
  declare weight: "regular" | "medium" | "semibold" | "bold" | undefined;

  /** The height of its lines. Unset: `normal`. The `leading` attribute. */
  declare leading: "tight" | "normal" | "relaxed" | "loose" | undefined;

  /**
   * Figures of one width, so that a time or a count that changes does not move what is beside it.
   * The `numeric` attribute.
   */
  declare numeric: boolean | undefined;

  /**
   * A line through it, for what no longer holds (an old price, a thing done). It is drawn, not
   * read out: say it in words too. The `strike` attribute.
   */
  declare strike: boolean | undefined;

  /**
   * The room between its edges and what it holds, on every side: a step of the spacing scale
   * (`--wui-spacing-<step>`). Unset: its own. The `padding` attribute.
   */
  declare padding:
    | 0
    | 0.5
    | 1
    | 1.5
    | 2
    | 2.5
    | 3
    | 3.5
    | 4
    | 5
    | 6
    | 8
    | 10
    | 12
    | 16
    | 20
    | 24
    | undefined;

  /**
   * The most lines it shows. What does not fit ends in an ellipsis; a screen reader, a search of
   * the page and a copy still have all of it. The `lines` attribute.
   */
  declare lines: number | undefined;

  /**
   * How it breaks: `anywhere` also inside a word that is too long for the line (an address, a
   * file name); `pre-wrap` keeps its own line breaks and spaces. Unset: between words. The `wrap`
   * attribute.
   */
  declare wrap: "anywhere" | "pre-wrap" | undefined;

  /** The side its lines are set on, in the direction of the text. The `align` attribute. */
  declare align: "start" | "center" | "end" | undefined;

  /**
   * For a line among others that take turns (a song's lyrics): `false` draws it faint and at
   * three quarters of its size, `true` brings it back, and it takes the room of its full size
   * either way. Left out, it is an ordinary text. The `text-focus` attribute.
   */
  declare textFocus: boolean | undefined;

  /**
   * The element it is. The `as` attribute; while absent, what the root's tag says. Default: "p".
   */
  declare as: "p" | "span" | "div";
}

/** Registers `<wui-text>`; safe to call more than once. */
export function defineText(): void {
  defineVisual("wui-text", WuiTextElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-text": WuiTextElement;
  }
}
