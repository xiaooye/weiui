<script lang="ts">
import { popoverContext } from "./context.ts";
import type { PopoverCloseProps } from "./types.ts";

let { child, children, ...rest }: PopoverCloseProps = $props();

const popover = popoverContext.get("PopoverClose");
// Its content names the button.
const props = $derived(popover.part((c) => c.getCloseProps({ label: null }), rest));
</script>

{#if child}
  {@render child({ props })}
{:else}
  <button {...props}>{@render children?.()}</button>
{/if}
