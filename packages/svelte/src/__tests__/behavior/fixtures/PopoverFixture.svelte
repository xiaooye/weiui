<script lang="ts">
import { Popover, PopoverClose, PopoverContent, PopoverTrigger } from "../../../index.ts";
</script>

<Popover>
  <PopoverTrigger>Settings</PopoverTrigger>
  <PopoverContent aria-label="Display settings">
    <label>Width <input class="wui-input" type="text" /></label>
    <PopoverClose>Done</PopoverClose>
  </PopoverContent>
</Popover>
<button type="button">Elsewhere</button>
<textarea aria-label="Notes" rows="2" readonly value={"Notes ".repeat(60)}></textarea>
