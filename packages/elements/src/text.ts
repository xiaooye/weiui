// Generated from packages/core/src/blueprint/components/text.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 4391347f870e6428
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** Text's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "text",
  k: [],
  p: { size: [2, "base"], color: [2, "foreground"], weight: [2], as: [2, "p"] },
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
      ],
      { "data-wui-component": "text", "data-part": "root" },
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
  declare size: "xs" | "sm" | "base" | "lg" | "xl";

  /** Its colour token. The `color` attribute. Default: "foreground". */
  declare color: "foreground" | "muted" | "primary" | "destructive" | "success";

  /** Its weight. The `weight` attribute. */
  declare weight: "regular" | "medium" | "semibold" | "bold" | undefined;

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
