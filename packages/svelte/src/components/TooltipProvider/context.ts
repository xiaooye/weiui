// Generated from packages/core/src/blueprint/components/tooltip-provider.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file.
// @generated 56f46dfd4fda8b55
import type { TooltipGroupController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding/core.svelte.ts";

/** What TooltipProvider shares with its parts. */
export const TooltipProviderContext =
  defineContext<CoreBinding<TooltipGroupController>>("TooltipProvider");
