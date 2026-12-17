import { define } from "./internal/define.js";
import { visualElement } from "./internal/visual.js";

/** `<wui-badge>`: a badge, styled by `variant` and `size`. */
export class WuiBadgeElement extends visualElement("badge") {}
/** `<wui-card>`: a card. */
export class WuiCardElement extends visualElement("card") {}
/** `<wui-divider>`: a separator. */
export class WuiDividerElement extends visualElement("divider", undefined, "separator") {}
/** `<wui-skeleton>`: a placeholder while content loads. */
export class WuiSkeletonElement extends visualElement("skeleton") {}
/** `<wui-spinner>`: a busy status. */
export class WuiSpinnerElement extends visualElement("spinner", undefined, "status") {}
/** `<wui-container>`: a page-width container. */
export class WuiContainerElement extends visualElement("container") {}
/** `<wui-stack>`: a one-dimensional layout. */
export class WuiStackElement extends visualElement("stack") {}
/** `<wui-grid>`: a two-dimensional layout. */
export class WuiGridElement extends visualElement("grid") {}
/** `<wui-aspect-ratio>`: a box of fixed proportions. */
export class WuiAspectRatioElement extends visualElement("aspectratio") {}

/** Registers the elements with no behavior: badge, card, divider, skeleton, spinner, layout. */
export function defineVisual(): void {
  define("wui-badge", WuiBadgeElement);
  define("wui-card", WuiCardElement);
  define("wui-divider", WuiDividerElement);
  define("wui-skeleton", WuiSkeletonElement);
  define("wui-spinner", WuiSpinnerElement);
  define("wui-container", WuiContainerElement);
  define("wui-stack", WuiStackElement);
  define("wui-grid", WuiGridElement);
  define("wui-aspect-ratio", WuiAspectRatioElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-badge": WuiBadgeElement;
    "wui-card": WuiCardElement;
    "wui-divider": WuiDividerElement;
    "wui-skeleton": WuiSkeletonElement;
    "wui-spinner": WuiSpinnerElement;
    "wui-container": WuiContainerElement;
    "wui-stack": WuiStackElement;
    "wui-grid": WuiGridElement;
    "wui-aspect-ratio": WuiAspectRatioElement;
  }
}
