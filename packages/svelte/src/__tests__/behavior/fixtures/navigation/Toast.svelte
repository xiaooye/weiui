<script lang="ts">
import { onDestroy } from "svelte";
import { Toaster, toast } from "../../../../index.ts";

let undone = $state(false);
// The toasts live in one queue for the page: the fixture takes its own away when it goes.
onDestroy(() => toast.dismiss());

const archive = () =>
  toast("Archived", {
    action: {
      label: "Undo",
      onClick: () => {
        undone = true;
      },
    },
  });
</script>

<button
  type="button"
  onclick={() => toast("Saved", { description: "Your changes are stored." })}
>Save</button>
<button type="button" onclick={() => toast.destructive("Delete failed")}>Delete</button>
<button type="button" onclick={archive}>Archive</button>
<p role="status">Undo: {undone ? "pressed" : "not pressed"}</p>
<Toaster />
