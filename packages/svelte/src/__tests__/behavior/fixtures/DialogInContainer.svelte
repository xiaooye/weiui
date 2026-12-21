<script lang="ts">
import { Dialog, DialogClose, DialogContent, DialogTitle, DialogTrigger } from "../../../index.ts";
</script>

<section aria-label="Preview" id="preview"></section>
<div id="page">
  <Dialog defaultOpen>
    <DialogTrigger>Edit profile</DialogTrigger>
    <DialogContent to="#preview">
      <DialogTitle>Edit profile</DialogTitle>
      <DialogClose>Cancel</DialogClose>
    </DialogContent>
  </Dialog>
</div>
