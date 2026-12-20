// Generated from packages/core/src/blueprint/components/badge.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated abaf32fef08f5da1
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** Badge's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "badge",
  k: [],
  p: { variant: [2, "solid"], color: [2, "primary"], size: [2, "md"] },
  r: (node: HTMLElement, host: WuiBadgeElement) => {
    put(
      node,
      [
        "wui-badge",
        (
          {
            solid: "wui-badge--solid",
            soft: "wui-badge--soft",
            outline: "wui-badge--outline",
          } as Record<string, string>
        )[String(host.variant)],
        (
          {
            destructive: "wui-badge--destructive",
            success: "wui-badge--success",
            warning: "wui-badge--warning",
          } as Record<string, string>
        )[String(host.color)],
        ({ sm: "wui-badge--sm", lg: "wui-badge--lg" } as Record<string, string>)[String(host.size)],
      ],
      {
        "data-wui-component": "badge",
        "data-part": "root",
        "data-variant": host.variant,
        "data-size": host.size,
      },
    );
  },
};

/**
 * `<wui-badge>`: Badge. The element is its root; the element writes the component's classes and
 * attributes on it, and makes no node of its own.
 */
export class WuiBadgeElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /**
   * @remarks Visual treatment of the badge: solid, soft or outlined. The `variant` attribute.
   * Default: "solid".
   */
  declare variant: "solid" | "soft" | "outline";

  /** @remarks Semantic color of the badge. The `color` attribute. Default: "primary". */
  declare color: "primary" | "destructive" | "success" | "warning";

  /** @remarks Badge height, padding and typography scale. The `size` attribute. Default: "md". */
  declare size: "sm" | "md" | "lg";
}

/** Registers `<wui-badge>`; safe to call more than once. */
export function defineBadge(): void {
  defineVisual("wui-badge", WuiBadgeElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-badge": WuiBadgeElement;
  }
}
