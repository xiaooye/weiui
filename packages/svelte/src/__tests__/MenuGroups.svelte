<script lang="ts">
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuRadioItem,
  MenuTrigger,
} from "../index.ts";

let { onSelect }: { onSelect: (value: string) => void } = $props();
</script>

<Menu defaultOpen>
  <MenuTrigger>Actions</MenuTrigger>
  <MenuContent inline>
    <MenuItem>New</MenuItem>
    <MenuGroup>
      <MenuLabel>Sort</MenuLabel>
      <MenuRadioItem value="name" {onSelect}>Name</MenuRadioItem>
      <MenuRadioItem value="date" {onSelect}>Date</MenuRadioItem>
    </MenuGroup>
    <MenuLabel>Loose</MenuLabel>
    <MenuItem>Close</MenuItem>
  </MenuContent>
</Menu>
