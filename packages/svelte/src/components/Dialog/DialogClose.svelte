<script lang="ts">
import { dialogContext } from "./context.ts";
import type { DialogCloseProps } from "./types.ts";

let { child, children, ...rest }: DialogCloseProps = $props();

const dialog = dialogContext.get("DialogClose");
// Its content names the button.
const props = $derived(dialog.part((c) => c.getCloseProps({ label: null }), rest));
</script>

{#if child}
  {@render child({ props })}
{:else}
  <button {...props}>{@render children?.()}</button>
{/if}
