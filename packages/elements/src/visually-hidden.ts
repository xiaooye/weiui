// Generated from packages/core/src/blueprint/components/visually-hidden.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated a76c46e78c303f6d
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** VisuallyHidden's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "visually-hidden",
  k: [],
  p: {},
  r: (node: HTMLElement) => {
    put(node, ["wui-sr-only"], { "data-wui-component": "visually-hidden", "data-part": "root" });
  },
};

/**
 * `<wui-visually-hidden>`: VisuallyHidden. The element is its root; the element writes the
 * component's classes and attributes on it, and makes no node of its own.
 */
export class WuiVisuallyHiddenElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;
}

/** Registers `<wui-visually-hidden>`; safe to call more than once. */
export function defineVisuallyHidden(): void {
  defineVisual("wui-visually-hidden", WuiVisuallyHiddenElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-visually-hidden": WuiVisuallyHiddenElement;
  }
}
