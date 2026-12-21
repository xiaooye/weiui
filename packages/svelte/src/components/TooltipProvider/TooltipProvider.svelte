<!-- Generated from packages/core/src/blueprint/components/tooltip-provider.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated c95be65e62f1556a -->
<!--
@component
Tooltips that share an open delay and a warm-up: once one has shown, the next opens at once. Every Tooltip inside it belongs to its group.
-->
<script lang="ts">
import { createTooltipGroupController } from "@weiui/core";
import { bindController } from "../../binding/core.svelte.ts";
import { TooltipProviderContext } from "./context.ts";
import { type TooltipProviderProps } from "./types.ts";

let { openDelay = 700, skipDelayDuration = 300, children }: TooltipProviderProps = $props();
const binding = bindController(() =>
  createTooltipGroupController({
    openDelay: () => openDelay,
    skipDelayDuration: () => skipDelayDuration,
  }),
);
TooltipProviderContext.set(binding);
</script>

{@render children?.()}
