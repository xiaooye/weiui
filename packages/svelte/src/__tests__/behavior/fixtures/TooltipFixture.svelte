<script lang="ts">
import { Tooltip, TooltipArrow, TooltipContent, TooltipTrigger } from "../../../index.ts";
</script>

<Tooltip>
  <TooltipTrigger>
    {#snippet child({ props })}
      <button type="button" {...props}>Save</button>
    {/snippet}
  </TooltipTrigger>
  <TooltipContent>Save changes<TooltipArrow /></TooltipContent>
</Tooltip>
<button type="button">Other</button>
