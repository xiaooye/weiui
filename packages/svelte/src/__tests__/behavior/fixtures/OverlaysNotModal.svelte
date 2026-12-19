<script lang="ts">
import {
  CommandPalette,
  Dialog,
  DialogClose,
  DialogContent,
  DialogTrigger,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerTrigger,
} from "../../../index.ts";

let presses = $state(0);
const commands = [{ id: "new", label: "New file" }];
</script>

<button type="button" style="margin-block-start: 70vh" onclick={() => (presses += 1)}>Behind</button>
<div role="status">Behind pressed: {presses}</div>
<Drawer modal={false}>
  <DrawerTrigger>Filters</DrawerTrigger>
  <DrawerContent aria-label="Filters">
    <DrawerClose>Close</DrawerClose>
  </DrawerContent>
</Drawer>
<Dialog modal={false}>
  <DialogTrigger>Profile</DialogTrigger>
  <DialogContent aria-label="Profile">
    <DialogClose>Close</DialogClose>
  </DialogContent>
</Dialog>
<CommandPalette label="Commands" modal={false} items={commands} />
