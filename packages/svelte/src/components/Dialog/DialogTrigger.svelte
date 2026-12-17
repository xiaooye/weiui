<script lang="ts">
import { dialogContext } from "./context.ts";
import type { DialogTriggerProps } from "./types.ts";

let { child, children, ...rest }: DialogTriggerProps = $props();

const dialog = dialogContext.get("DialogTrigger");
const props = $derived(dialog.part((c) => c.getTriggerProps(), { type: "button", ...rest }));
</script>

{#if child}
  {@render child({ props })}
{:else}
  <button {...props}>{@render children?.()}</button>
{/if}
