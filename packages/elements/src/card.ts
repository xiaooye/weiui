// Generated from packages/core/src/blueprint/components/card.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 346922b72b3aa3d0
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** Card's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "card",
  k: ["header", "content", "footer"],
  p: { variant: [2, "elevated"] },
  r: (node: HTMLElement, host: WuiCardElement) => {
    put(
      node,
      [
        "wui-card",
        ({ outlined: "wui-card--outlined", filled: "wui-card--filled" } as Record<string, string>)[
          String(host.variant)
        ],
      ],
      { "data-wui-component": "card", "data-part": "root", "data-variant": host.variant },
    );
  },
  parts: {
    header: (node: HTMLElement) => {
      put(node, ["wui-card__header"]);
    },
    content: (node: HTMLElement) => {
      put(node, ["wui-card__content"]);
    },
    footer: (node: HTMLElement) => {
      put(node, ["wui-card__footer"]);
    },
  },
};

/**
 * `<wui-card>`: Card. The element is its root; the element writes the component's classes and
 * attributes on it, and on its parts, the consumer's nodes marked `data-part="header"`
 * (CardHeader), `data-part="content"` (CardContent), `data-part="footer"` (CardFooter), and makes
 * no node of its own.
 */
export class WuiCardElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /**
   * @remarks Surface treatment of the card: elevated, outlined or filled. The `variant`
   * attribute. Default: "elevated".
   */
  declare variant: "elevated" | "outlined" | "filled";
}

/** Registers `<wui-card>`; safe to call more than once. */
export function defineCard(): void {
  defineVisual("wui-card", WuiCardElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-card": WuiCardElement;
  }
}
