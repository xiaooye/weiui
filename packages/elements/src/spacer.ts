// Generated from packages/core/src/blueprint/components/spacer.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 5405a07955bb064a
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** Spacer's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "spacer",
  k: [],
  p: {},
  r: (node: HTMLElement) => {
    put(node, ["wui-spacer"], {
      "data-wui-component": "spacer",
      "data-part": "root",
      "aria-hidden": "true",
    });
  },
};

/**
 * `<wui-spacer>`: Spacer. The element is its root; the element writes the component's classes and
 * attributes on it, and makes no node of its own.
 */
export class WuiSpacerElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;
}

/** Registers `<wui-spacer>`; safe to call more than once. */
export function defineSpacer(): void {
  defineVisual("wui-spacer", WuiSpacerElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-spacer": WuiSpacerElement;
  }
}
