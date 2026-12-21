<script lang="ts">
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "../index.ts";
</script>

<TooltipProvider openDelay={500}>
  {#each ["Save", "Open"] as name (name)}
    <Tooltip>
      <TooltipTrigger>
        {#snippet child({ props })}
          <button type="button" {...props}>{name}</button>
        {/snippet}
      </TooltipTrigger>
      <TooltipContent>{name} the file</TooltipContent>
    </Tooltip>
  {/each}
</TooltipProvider>
