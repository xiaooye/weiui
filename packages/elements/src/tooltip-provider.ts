// Generated from packages/core/src/blueprint/components/tooltip-provider.ts by `pnpm --filter @weiui/elements generate`: change the blueprint, not this file.
// @generated 451befb9c8974bb6
import { createTooltipGroupController } from "@weiui/core/controllers";
import { define, type Family, type Place, WuiElement, type X } from "./runtime/element.js";
import { binding } from "./runtime/models.js";
import { slot } from "./runtime/render.js";

/** The events `<wui-tooltip-provider>` and its parts dispatch. */
export interface WuiTooltipProviderEventMap extends HTMLElementEventMap {}

/** TooltipProvider's plan, compiled: its parts, its models and its controller. */
const family: Family = {
  t: "tooltip-provider",
  root: {
    n: "TooltipProvider",
    r: (x: X, pl: Place) => {
      slot(x, pl, "default", undefined, 1);
    },
    p: { openDelay: [4, 700], skipDelayDuration: [4, 300] },
    sl: { default: [] },
  },
  k: [],
  ctl: (x: X) =>
    createTooltipGroupController({
      openDelay: () => x.p("openDelay"),
      skipDelayDuration: () => x.p("skipDelayDuration"),
    } as never),
  cb: binding,
};

/**
 * `<wui-tooltip-provider>`: TooltipProvider, upgraded in place from the HTML a consumer writes
 * (see the README's reference).
 */
export class WuiTooltipProviderElement extends WuiElement<WuiTooltipProviderEventMap> {
  static override readonly family: Family = family;

  /**
   * Milliseconds a tooltip of the group waits before it opens, where it gives no delay of its
   * own.
   */
  declare openDelay: number;

  /** Milliseconds after the last tooltip closed in which the next opens at once. */
  declare skipDelayDuration: number;
}

/** Registers `<wui-tooltip-provider>`; safe to call more than once. */
export function defineTooltipProvider(): void {
  define("wui-tooltip-provider", WuiTooltipProviderElement);
}

declare global {
  interface HTMLElementTagNameMap {
    "wui-tooltip-provider": WuiTooltipProviderElement;
  }
}
