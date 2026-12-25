// Generated from packages/core/src/blueprint/components/icon-tile.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated a4dbca3cedf251a1
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** IconTile's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "icon-tile",
  k: [],
  p: { color: [2], size: [2, "md"], shape: [2, "box"], variant: [2, "solid"] },
  r: (node: HTMLElement, host: WuiIconTileElement) => {
    put(
      node,
      [
        "wui-icon-tile",
        ({ sm: "wui-icon-tile--sm", lg: "wui-icon-tile--lg" } as Record<string, string>)[
          String(host.size)
        ],
        ({ round: "wui-icon-tile--round" } as Record<string, string>)[String(host.shape)],
        ({ soft: "wui-icon-tile--soft" } as Record<string, string>)[String(host.variant)],
      ],
      { "data-wui-component": "icon-tile", "data-part": "root" },
      { "aria-hidden": "true" },
      { "--wui-icon-tile-color": host.color },
    );
  },
};

/**
 * `<wui-icon-tile>`: IconTile. The element is its root; the element writes the component's
 * classes and attributes on it, and makes no node of its own.
 */
export class WuiIconTileElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /** The color of its ground, any CSS color. Default: the theme's accent. The `color` attribute. */
  declare color: string | undefined;

  /** @remarks 18, 38 or 48 pixels. The `size` attribute. Default: "md". */
  declare size: "sm" | "md" | "lg";

  /**
   * @remarks `round` is a circle, for a sign that says how something is. The `shape` attribute.
   * Default: "box".
   */
  declare shape: "box" | "round";

  /**
   * @remarks `soft` is as quiet as a control, and only the icon has the color. The `variant`
   * attribute. Default: "solid".
   */
  declare variant: "solid" | "soft";
}

/** Registers `<wui-icon-tile>`; safe to call more than once. */
export function defineIconTile(): void {
  defineVisual("wui-icon-tile", WuiIconTileElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-icon-tile": WuiIconTileElement;
  }
}
