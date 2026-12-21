// Generated from packages/core/src/blueprint/components/divider.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 3b51ac8b2c7d92e5
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** Divider's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "divider",
  k: [],
  p: { orientation: [2, "horizontal"] },
  r: (node: HTMLElement, host: WuiDividerElement) => {
    put(
      node,
      [
        "wui-divider",
        (host.orientation as unknown) === "vertical" ? "wui-divider--vertical" : undefined,
      ],
      {
        "data-wui-component": "divider",
        "data-part": "root",
        "aria-orientation": host.orientation,
      },
      { role: "separator" },
    );
  },
};

/**
 * `<wui-divider>`: Divider. The element is its root; the element writes the component's classes
 * and attributes on it, and makes no node of its own.
 */
export class WuiDividerElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /** The axis it is drawn along. The `orientation` attribute. Default: "horizontal". */
  declare orientation: "horizontal" | "vertical";
}

/** Registers `<wui-divider>`; safe to call more than once. */
export function defineDivider(): void {
  defineVisual("wui-divider", WuiDividerElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-divider": WuiDividerElement;
  }
}
