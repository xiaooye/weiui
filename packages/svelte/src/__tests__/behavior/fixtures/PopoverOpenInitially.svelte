<script lang="ts">
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "../../../index.ts";
</script>

<Popover defaultOpen>
  <PopoverTrigger>Settings</PopoverTrigger>
  <PopoverContent aria-label="Display settings">
    <label>Width <input class="wui-input" type="text" /></label>
    <PopoverClose>Done</PopoverClose>
  </PopoverContent>
</Popover>
<button type="button">Elsewhere</button>
