<!-- Generated from packages/core/src/blueprint/components/popover.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated fe3db3dece79e382 -->
<!--
@component
An arrow on the edge that faces the trigger, pointing at its middle.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { PopoverContext } from "./context.ts";
import { type PopoverArrowProps } from "./types.ts";

let { size = 8, class: className, ...rest }: PopoverArrowProps = $props();
const root = PopoverContext.get("PopoverArrow");
</script>

<span
  {...partProps(root.controller.getArrowProps(), { ...rest, "data-arrow-size": size })}
  class={["wui-popover__arrow", className]}
></span>
