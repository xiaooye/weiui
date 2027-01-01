// Generated from packages/core/src/blueprint/components/container.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 82dbc6fada511dc4
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** Container's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "container",
  k: [],
  p: { padding: [2], maxWidth: [2] },
  r: (node: HTMLElement, host: WuiContainerElement) => {
    put(
      node,
      ["wui-container", (host.padding as unknown) === "none" ? "wui-p-0" : undefined],
      { "data-wui-component": "container", "data-part": "root" },
      {},
      { "max-inline-size": host.maxWidth },
    );
  },
};

/**
 * `<wui-container>`: Container. The element is its root; the element writes the component's
 * classes and attributes on it, and makes no node of its own.
 */
export class WuiContainerElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /**
   * `none`: it has no padding of its own, for content that brings its own. The `padding`
   * attribute.
   */
  declare padding: "none" | undefined;

  /** Its greatest inline size: any CSS length ("80ch", "1200px"). The `max-width` attribute. */
  declare maxWidth: string | undefined;
}

/** Registers `<wui-container>`; safe to call more than once. */
export function defineContainer(): void {
  defineVisual("wui-container", WuiContainerElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-container": WuiContainerElement;
  }
}
