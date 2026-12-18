<script lang="ts">
import { Button } from "../../../../index.ts";

let saves = $state(0);
let uploads = $state(0);
let bold = $state(false);
let uploading = $state(false);
</script>

<Button onclick={() => saves++}>Save</Button>
<Button aria-pressed={bold ? "true" : "false"} onclick={() => (bold = !bold)}>Bold</Button>
<Button disabled onclick={() => (saves += 100)}>Delete</Button>
<Button
  loading={uploading}
  onclick={() => {
    uploads++;
    uploading = true;
  }}>Upload</Button
>
<Button onclick={() => (uploading = false)}>Finish upload</Button>
<p role="status" aria-label="Activity">Saves: {saves}, uploads: {uploads}</p>
