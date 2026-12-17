<script lang="ts">
import { popoverContext } from "./context.ts";
import type { PopoverTriggerProps } from "./types.ts";

let { child, children, ...rest }: PopoverTriggerProps = $props();

const popover = popoverContext.get("PopoverTrigger");
const props = $derived(popover.part((c) => c.getTriggerProps(), { type: "button", ...rest }));
</script>

{#if child}
  {@render child({ props })}
{:else}
  <button {...props}>{@render children?.()}</button>
{/if}
