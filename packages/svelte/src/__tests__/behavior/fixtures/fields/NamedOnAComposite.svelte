<script lang="ts">
import { FileUpload, Slider } from "../../../../index.ts";
</script>

<Slider aria-label="Volume" defaultValue={40} />
<Slider aria-label="Price" defaultValue={[20, 80]} />
<FileUpload aria-label="Receipts" />
