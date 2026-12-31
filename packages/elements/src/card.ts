// Generated from packages/core/src/blueprint/components/card.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated ebe3b70449c19d72
import {
  defineVisual,
  put,
  slotted,
  type VisualFamily,
  WuiVisualElement,
} from "./runtime/visual.js";

/** Card's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "card",
  k: ["header", "content", "footer"],
  p: { tint: [2], scheme: [2], padding: [6], flush: [1], variant: [2, "elevated"] },
  r: (node: HTMLElement, host: WuiCardElement) => {
    put(
      node,
      [
        "wui-card",
        host.tint !== undefined ? "wui-card--tinted" : undefined,
        (host.scheme as unknown) === "dark" ? "wui-card--dark" : undefined,
        (host.scheme as unknown) === "dark" ? "dark" : undefined,
        slotted(host, "picture") ? "wui-card--pictured" : undefined,
        host.flush ? "wui-card--flush" : undefined,
        host.padding === undefined ? undefined : `wui-p-${host.padding}`,
        (
          {
            outlined: "wui-card--outlined",
            filled: "wui-card--filled",
            flat: "wui-card--flat",
          } as Record<string, string>
        )[String(host.variant)],
      ],
      { "data-wui-component": "card", "data-part": "root", "data-variant": host.variant },
      {},
      { "--wui-card-tint": host.tint },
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
  s: {
    picture: (node: HTMLElement) => {
      put(node, ["wui-card__picture"]);
    },
  },
};

/**
 * `<wui-card>`: Card. The element is its root; the element writes the component's classes and
 * attributes on it, and on its parts, the consumer's nodes marked `data-part="header"`
 * (CardHeader), `data-part="content"` (CardContent), `data-part="footer"` (CardFooter), and on
 * its children marked `slot="picture"`, and makes no node of its own.
 */
export class WuiCardElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /**
   * A color that shines over it from the corner that faces the light: a service's, a cover's. The
   * `tint` attribute.
   */
  declare tint: string | undefined;

  /**
   * `dark`: a card that is dark on a light page as well, for what is shown by its own light. The
   * `scheme` attribute.
   */
  declare scheme: "dark" | undefined;

  /**
   * The room between its edges and what it holds: a step of the spacing scale, or `none` for
   * content that brings its own. Unlike `flush`, it does not cut what it holds. The `padding`
   * attribute.
   */
  declare padding: "none" | 1 | 2 | 3 | 4 | 5 | 6 | 8 | undefined;

  /**
   * What it holds reaches its edges and is cut by its corners, such as a map or a frame. The card
   * has no padding then. The `flush` attribute.
   */
  declare flush: boolean | undefined;

  /**
   * @remarks Surface treatment of the card: elevated, outlined, filled, or `flat` (the raised
   * surface with no line and no shadow, padded itself: its parts add none). The `variant`
   * attribute. Default: "elevated".
   */
  declare variant: "elevated" | "outlined" | "filled" | "flat";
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
