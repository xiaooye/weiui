// Generated from packages/core/src/blueprint/components/list.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 0e9f8497f27f9ecc
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** List's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "list",
  k: [],
  p: { density: [2, "comfortable"], label: [2] },
  r: (node: HTMLElement, host: WuiListElement) => {
    put(
      node,
      ["wui-list"],
      { "data-wui-component": "list", "data-part": "root", "data-density": host.density },
      { role: "list", "aria-label": host.label },
    );
  },
};

/**
 * `<wui-list>`: List. The element is its root; the element writes the component's classes and
 * attributes on it, and makes no node of its own.
 */
export class WuiListElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /**
   * How much room its rows take. `dense` is for a line of text each, `comfortable` for a cover
   * beside two lines, `relaxed` for longer text beside a picture, level with its top. The
   * `density` attribute. Default: "comfortable".
   */
  declare density: "dense" | "comfortable" | "relaxed";

  /** What the items are, for a screen reader. The `label` attribute. */
  declare label: string | undefined;
}

/** Registers `<wui-list>`; safe to call more than once. */
export function defineList(): void {
  defineVisual("wui-list", WuiListElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-list": WuiListElement;
  }
}
