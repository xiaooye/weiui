<script lang="ts">
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "../../../index.ts";
</script>

<Dialog defaultOpen>
  <DialogTrigger>Edit profile</DialogTrigger>
  <DialogContent>
    <DialogTitle>Edit profile</DialogTitle>
    <DialogDescription>Change your name, then save.</DialogDescription>
    <label>Name <input class="wui-input" type="text" /></label>
    <DialogClose>Cancel</DialogClose>
  </DialogContent>
</Dialog>
