<!-- Generated from packages/core/src/blueprint/components/tooltip.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated c7521af8fb2228fc -->
<!--
@component
An arrow on the edge that faces the trigger, pointing at its middle.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { TooltipContext } from "./context.ts";
import { type TooltipArrowProps } from "./types.ts";

let { size = 8, class: className, ...rest }: TooltipArrowProps = $props();
const root = TooltipContext.get("TooltipArrow");
</script>

<span
  {...partProps(root.controller.getArrowProps(), { ...rest, "data-arrow-size": size })}
  class={["wui-tooltip__arrow", className]}
></span>
