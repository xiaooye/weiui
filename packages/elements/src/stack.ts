// Generated from packages/core/src/blueprint/components/stack.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated ebd38bad41f7a207
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** Stack's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "stack",
  k: [],
  p: { gap: [4], direction: [2, "column"], wrap: [1, false] },
  r: (node: HTMLElement, host: WuiStackElement) => {
    put(
      node,
      [
        "wui-stack",
        ({ row: "wui-stack--row" } as Record<string, string>)[String(host.direction)],
        ({ true: "wui-stack--wrap" } as Record<string, string>)[String(host.wrap)],
      ],
      { "data-wui-component": "stack", "data-part": "root" },
      {},
      { gap: host.gap === undefined ? undefined : `var(--wui-spacing-${host.gap})` },
    );
  },
};

/**
 * `<wui-stack>`: Stack. The element is its root; the element writes the component's classes and
 * attributes on it, and makes no node of its own.
 */
export class WuiStackElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /** The gap between children: a spacing token step (0–8). The `gap` attribute. */
  declare gap: number | undefined;

  /** Stack's `direction`. The `direction` attribute. Default: "column". */
  declare direction: "column" | "row";

  /** Stack's `wrap`. The `wrap` attribute. Default: false. */
  declare wrap: boolean;
}

/** Registers `<wui-stack>`; safe to call more than once. */
export function defineStack(): void {
  defineVisual("wui-stack", WuiStackElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-stack": WuiStackElement;
  }
}
