import type { TooltipController } from "@weiui/core";
import { type CoreBinding, defineContext } from "../../binding.svelte.ts";

export const tooltipContext = defineContext<CoreBinding<TooltipController>>("Tooltip");
