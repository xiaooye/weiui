<script lang="ts">
import { Tooltip, TooltipContent, TooltipTrigger } from "../index.ts";

let { openDelay }: { openDelay: number } = $props();
</script>

<Tooltip {openDelay}>
  <TooltipTrigger>
    {#snippet child({ props })}
      <button type="button" {...props}>Save</button>
    {/snippet}
  </TooltipTrigger>
  <TooltipContent>Save changes</TooltipContent>
</Tooltip>
