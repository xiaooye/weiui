<script lang="ts">
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from "../../../index.ts";

let last = $state("none");
let wrap = $state(false);
</script>

<Menu>
  <MenuTrigger>Actions</MenuTrigger>
  <MenuContent>
    <MenuItem onSelect={() => (last = "Copy")}>Copy</MenuItem>
    <MenuItem disabled onSelect={() => (last = "Cut")}>Cut</MenuItem>
    <MenuItem onSelect={() => (last = "Paste")}>Paste</MenuItem>
    <MenuItem onSelect={() => (last = "Delete")}>Delete</MenuItem>
    <MenuItem onSelect={() => (last = "Duplicate")}>Duplicate</MenuItem>
    <MenuSeparator />
    <MenuCheckboxItem bind:checked={wrap}>Word wrap</MenuCheckboxItem>
  </MenuContent>
</Menu>
<button type="button">Next</button>
<p role="status">Last action: {last}</p>
