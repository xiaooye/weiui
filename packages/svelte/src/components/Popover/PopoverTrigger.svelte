<!-- Generated from packages/core/src/blueprint/components/popover.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 993a081b2e3ed016 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { PopoverContext } from "./context.ts";
import { type PopoverTriggerProps } from "./types.ts";

let { children, child, class: className, ...rest }: PopoverTriggerProps = $props();
const root = PopoverContext.get("PopoverTrigger");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getTriggerProps(), rest), class: ["wui-popover__trigger", className] } })}
{:else}
  <button
    {...partProps(root.controller.getTriggerProps(), { type: "button", ...rest })}
    class={["wui-popover__trigger", className]}
    {@attach diagnosed({"name":"PopoverTrigger","visible":"PopoverTrigger"}, child !== undefined)}
  >
    {@render children?.()}
  </button>
{/if}
