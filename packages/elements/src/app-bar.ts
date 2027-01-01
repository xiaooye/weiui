// Generated from packages/core/src/blueprint/components/app-bar.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 4d0c745875743e3b
import { defineVisual, put, type VisualFamily, WuiVisualElement } from "./runtime/visual.js";

/** AppBar's plan, compiled: what the element writes on its root and its parts. */
const family: VisualFamily = {
  t: "app-bar",
  k: ["brand", "nav", "link", "actions"],
  p: { padding: [2], position: [2, "sticky"], color: [2, "surface"] },
  r: (node: HTMLElement, host: WuiAppBarElement) => {
    put(
      node,
      ["wui-app-bar", (host.padding as unknown) === "none" ? "wui-p-0" : undefined],
      {
        "data-wui-component": "app-bar",
        "data-part": "root",
        "data-position": host.position,
        "data-color": host.color,
      },
      { role: "banner" },
    );
  },
  parts: {
    brand: (node: HTMLElement) => {
      put(node, ["wui-app-bar__brand"]);
    },
    nav: (node: HTMLElement) => {
      put(node, ["wui-app-bar__nav"]);
    },
    link: (node: HTMLElement) => {
      put(
        node,
        ["wui-app-bar__link"],
        {
          "data-active":
            node.getAttribute("data-active") !== null &&
            node.getAttribute("data-active") !== "false"
              ? ""
              : undefined,
          "aria-current":
            node.getAttribute("data-active") !== null &&
            node.getAttribute("data-active") !== "false"
              ? "page"
              : undefined,
        },
        { type: "button" },
      );
    },
    actions: (node: HTMLElement) => {
      put(node, ["wui-app-bar__actions"]);
    },
  },
  a: ["data-active"],
};

/**
 * `<wui-app-bar>`: AppBar. The element is its root; the element writes the component's classes
 * and attributes on it, and on its parts, the consumer's nodes marked `data-part="brand"`
 * (AppBarBrand), `data-part="nav"` (AppBarNav), `data-part="link"` (AppBarLink),
 * `data-part="actions"` (AppBarActions), and makes no node of its own.
 */
export class WuiAppBarElement extends WuiVisualElement {
  static override readonly family: VisualFamily = family;

  /**
   * `none`: it has no padding of its own, for content that brings its own. The `padding`
   * attribute.
   */
  declare padding: "none" | undefined;

  /** How it stays on the page as it scrolls. The `position` attribute. Default: "sticky". */
  declare position: "static" | "sticky" | "fixed";

  /** Its background. The `color` attribute. Default: "surface". */
  declare color: "surface" | "primary" | "transparent";
}

/** Registers `<wui-app-bar>`; safe to call more than once. */
export function defineAppBar(): void {
  defineVisual("wui-app-bar", WuiAppBarElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-app-bar": WuiAppBarElement;
  }
}
