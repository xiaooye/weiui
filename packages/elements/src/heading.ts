// Generated from packages/core/src/blueprint/components/heading.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated c52ca9052c26e8ca
import { atSize, atSizes, type HeadingAt } from "@weiui/core";
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** Heading's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "heading",
  k: [],
  p: { level: [4, 2], size: [6], at: [16], lines: [4], wrap: [2], align: [2] },
  o: ["h(1|2|3|4|5|6)", "level"],
  r: (node: HTMLElement, host: WuiHeadingElement) => {
    put(
      node,
      [
        "wui-heading",
        !(host.size !== undefined)
          ? host.level === undefined
            ? undefined
            : `wui-heading--${host.level}`
          : undefined,
        host.size === undefined ? undefined : `wui-heading--${host.size}`,
        host.lines !== undefined ? "wui-lines" : undefined,
        (host.wrap as unknown) === "anywhere" ? "wui-wrap-anywhere" : undefined,
        (host.wrap as unknown) === "pre-wrap" ? "wui-wrap-pre" : undefined,
        (host.align as unknown) === "start" ? "wui-text-start" : undefined,
        (host.align as unknown) === "center" ? "wui-text-center" : undefined,
        (host.align as unknown) === "end" ? "wui-text-end" : undefined,
      ],
      { "data-wui-component": "heading", "data-part": "root", "data-at": atSizes(host.at) },
      {},
      {
        "--wui-lines": host.lines,
        "font-size": atSize(host.at, host.size ?? host.level, "--wui-heading-size"),
        "font-weight": atSize(host.at, host.size ?? host.level, "--wui-heading-weight"),
      },
    );
  },
};

/**
 * `<wui-heading>`: Heading. Its root is the `<h1>`, `<h2>`, `<h3>`, `<h4>`, `<h5>`, `<h6>` the
 * consumer writes in the element; the element writes the component's classes and attributes on
 * it, and makes no node of its own.
 */
export class WuiHeadingElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /**
   * Its level in the page's outline. The `level` attribute; while absent, what the root's tag
   * says. Default: 2.
   */
  declare level: 1 | 2 | 3 | 4 | 5 | 6;

  /**
   * The level it looks like, where its place in the outline asks for another size. Default: its
   * `level`. `display` is larger than any of them, for the first words of a page. The `size`
   * attribute.
   */
  declare size: 2 | 3 | 4 | 5 | "display" | undefined;

  /**
   * Its props by the size of the room it stands in (the shell's content or pane, a dialog, a
   * drawer, or `data-wui-room`; the window outside them): `xs` from 400px, `sm` 640, `md` 768,
   * `lg` 1024, `xl` 1280, `2xl` 1536, `3xl` 2048. A size applies from its width up; what it
   * leaves unset comes from the next smaller one, then from the component's own props. It may set
   * `size`. The `at` attribute, as JSON.
   */
  declare at: HeadingAt | undefined;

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
}

/** Registers `<wui-heading>`; safe to call more than once. */
export function defineHeading(): void {
  defineVisual("wui-heading", WuiHeadingElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-heading": WuiHeadingElement;
  }
}
