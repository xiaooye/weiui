<script lang="ts">
import { Tooltip, TooltipContent, TooltipTrigger } from "../index.ts";

let { openDelay }: { openDelay: number } = $props();
</script>

<Tooltip {openDelay}>
  <TooltipTrigger>Save</TooltipTrigger>
  <TooltipContent>Save changes</TooltipContent>
</Tooltip>
