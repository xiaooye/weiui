// Generated from packages/core/src/blueprint/components/tooltip.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated a8cf7f0513ae6bec
import type { TooltipController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What Tooltip shares with its parts. */
export const TooltipContext = defineContext<
  CoreBinding<TooltipController> & {
    readonly side: "top" | "bottom" | "start" | "end" | "left" | "right";
    readonly align: "start" | "center" | "end";
    readonly offset: number;
  }
>("Tooltip");
