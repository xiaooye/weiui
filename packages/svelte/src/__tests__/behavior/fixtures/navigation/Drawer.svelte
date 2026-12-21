<script lang="ts">
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTrigger,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
} from "../../../../index.ts";
</script>

<Drawer>
  <DrawerTrigger>Filters</DrawerTrigger>
  <DrawerContent aria-label="Filters">
    <label>Search <input class="wui-input" type="text" /></label>
    <Menu>
      <MenuTrigger>Sort</MenuTrigger>
      <MenuContent>
        <MenuItem>Newest</MenuItem>
        <MenuItem>Oldest</MenuItem>
      </MenuContent>
    </Menu>
    <DrawerClose>Close</DrawerClose>
  </DrawerContent>
</Drawer>
<button type="button">After</button>
