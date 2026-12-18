<!-- Generated from packages/core/src/blueprint/components/stepper.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated e91053de0303e1b8 -->
<!--
@component
The line from one step to the next: completed once the stepper is past it.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { StepContext, StepperItems } from "./context.ts";
import { type StepSeparatorProps } from "./types.ts";

let { index, class: className, ...rest }: StepSeparatorProps = $props();
const root = StepContext.get("StepSeparator");
const item = StepperItems.get("StepSeparator").register(() => ({}), "StepSeparator");
</script>

<div
  {...partProps(root.controller.getSeparatorProps(index ?? item.index), rest)}
  class={["wui-step__separator", className]}
  {@attach item.attach}
></div>
