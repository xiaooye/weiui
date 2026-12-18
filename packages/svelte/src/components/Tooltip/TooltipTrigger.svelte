<!-- Generated from packages/core/src/blueprint/components/tooltip.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 6f9156c10d1604c8 -->
<!--
@component
The element the tooltip describes: the consumer's own single child (a button, a link), which takes the trigger's props.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { TooltipContext } from "./context.ts";
import { type TooltipTriggerProps } from "./types.ts";

let {
  children,
  child,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: TooltipTriggerProps = $props();
const root = TooltipContext.get("TooltipTrigger");
</script>

{@render child?.({ props: { ...partProps(root.controller.getTriggerProps({ describedBy: (ariaDescribedbyAttribute ?? undefined) }), rest), class: [className] } })}
