<script lang="ts">
import { FileUpload } from "../../../../index.ts";
import FormHarness from "../FormHarness.svelte";
</script>

<FormHarness>
  <FileUpload
    label="Attachments"
    hint="Images or PDF, up to 1 MB"
    multiple
    accept="image/*,.pdf"
    maxSize={1048576}
    maxFiles={2}
    name="attachments"
  />
</FormHarness>
