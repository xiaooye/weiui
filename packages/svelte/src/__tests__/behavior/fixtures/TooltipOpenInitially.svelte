<script lang="ts">
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../index.ts";
</script>

<Tooltip defaultOpen>
  <TooltipTrigger>
    {#snippet child({ props })}
      <button type="button" {...props}>Save</button>
    {/snippet}
  </TooltipTrigger>
  <TooltipContent>Save changes</TooltipContent>
</Tooltip>
<button type="button">Other</button>
