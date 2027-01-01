// Generated from packages/core/src/blueprint/components/button-group.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 709e1052b74e6390
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** ButtonGroup's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "button-group",
  k: [],
  p: { orientation: [2, "horizontal"], variant: [2, "attached"], size: [2] },
  r: (node: HTMLElement, host: WuiButtonGroupElement) => {
    put(
      node,
      [
        "wui-button-group",
        (host.orientation as unknown) === "vertical" ? "wui-button-group--vertical" : undefined,
        (host.variant as unknown) === "spaced" ? "wui-button-group--spaced" : undefined,
      ],
      {
        "data-wui-component": "button-group",
        "data-part": "root",
        "data-size": host.size,
        "data-orientation": host.orientation,
        "data-variant": host.variant,
      },
      { role: "group" },
    );
  },
};

/**
 * `<wui-button-group>`: ButtonGroup. The element is its root; the element writes the component's
 * classes and attributes on it, and makes no node of its own.
 */
export class WuiButtonGroupElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /**
   * Whether its buttons sit in a row or a column. The `orientation` attribute. Default:
   * "horizontal".
   */
  declare orientation: "horizontal" | "vertical";

  /**
   * `attached` joins the buttons; `spaced` keeps each one's corners, with a gap. The `variant`
   * attribute. Default: "attached".
   */
  declare variant: "attached" | "spaced";

  /** The size of each button that gives none of its own. The `size` attribute. */
  declare size: "xs" | "sm" | "md" | "lg" | "xl" | "2xl" | "icon" | undefined;
}

/** Registers `<wui-button-group>`; safe to call more than once. */
export function defineButtonGroup(): void {
  defineVisual("wui-button-group", WuiButtonGroupElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-button-group": WuiButtonGroupElement;
  }
}
