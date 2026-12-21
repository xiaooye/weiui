<script lang="ts">
import { Drawer, DrawerClose, DrawerContent, DrawerTrigger } from "../../../../index.ts";
</script>

<Drawer defaultOpen>
  <DrawerTrigger>Filters</DrawerTrigger>
  <DrawerContent aria-label="Filters">
    <label>Search <input class="wui-input" type="text" /></label>
    <DrawerClose>Close</DrawerClose>
  </DrawerContent>
</Drawer>
<button type="button">After</button>
