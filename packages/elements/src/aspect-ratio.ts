// Generated from packages/core/src/blueprint/components/aspect-ratio.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 7f7eb0e20fdec353
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** AspectRatio's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "aspect-ratio",
  k: [],
  p: { ratio: [4, 1.7777777777777777] },
  r: (node: HTMLElement, host: WuiAspectRatioElement) => {
    put(
      node,
      ["wui-aspect-ratio"],
      { "data-wui-component": "aspect-ratio", "data-part": "root" },
      {},
      { "aspect-ratio": host.ratio },
    );
  },
};

/**
 * `<wui-aspect-ratio>`: AspectRatio. The element is its root; the element writes the component's
 * classes and attributes on it, and makes no node of its own.
 */
export class WuiAspectRatioElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /** The ratio, width over height. The `ratio` attribute. Default: 1.7777777777777777. */
  declare ratio: number;
}

/** Registers `<wui-aspect-ratio>`; safe to call more than once. */
export function defineAspectRatio(): void {
  defineVisual("wui-aspect-ratio", WuiAspectRatioElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-aspect-ratio": WuiAspectRatioElement;
  }
}
