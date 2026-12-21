<script lang="ts">
import {
  CommandPalette,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  SpeedDial,
  SpeedDialAction,
} from "../../../index.ts";

let keep = $state(false);
let presses = $state(0);
const commands = [{ id: "new", label: "New file" }];
const asked = (event: MouseEvent) => {
  presses += 1;
  if (keep) event.preventDefault();
};
</script>

<label><input type="checkbox" bind:checked={keep} /> Keep open</label>
<button type="button" style="margin-block-start: 70vh">Elsewhere</button>
<div role="status">Outside presses: {presses}</div>
<Menu>
  <MenuTrigger>Actions</MenuTrigger>
  <MenuContent onInteractOutside={asked}>
    <MenuItem>Copy</MenuItem>
  </MenuContent>
</Menu>
<CommandPalette label="Commands" items={commands} onInteractOutside={asked} />
<SpeedDial label="Quick actions" onInteractOutside={asked}>
  <SpeedDialAction label="Share">S</SpeedDialAction>
</SpeedDial>
