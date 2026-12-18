// Generated from packages/core/src/blueprint/components/grid.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated d6d6ecc6963c4353
import { gridColumns } from "@weiui/core";
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** Grid's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "grid",
  k: [],
  p: { columns: [6], gap: [4] },
  r: (node: HTMLElement, host: WuiGridElement) => {
    put(
      node,
      ["wui-grid"],
      { "data-wui-component": "grid", "data-part": "root" },
      {},
      {
        "grid-template-columns": gridColumns(host.columns),
        gap: host.gap === undefined ? undefined : `var(--wui-spacing-${host.gap})`,
      },
    );
  },
};

/**
 * `<wui-grid>`: Grid. The element is its root; the element writes the component's classes and
 * attributes on it, and makes no node of its own.
 */
export class WuiGridElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /**
   * The number of equal columns, or a `grid-template-columns` value as written. The `columns`
   * attribute.
   */
  declare columns: string | number | undefined;

  /** The gap between its items: a spacing token step (0–8). The `gap` attribute. */
  declare gap: number | undefined;
}

/** Registers `<wui-grid>`; safe to call more than once. */
export function defineGrid(): void {
  defineVisual("wui-grid", WuiGridElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-grid": WuiGridElement;
  }
}
