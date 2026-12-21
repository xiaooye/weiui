<script lang="ts">
import { TreeView } from "../../../../index.ts";
import { FILES } from "./files.ts";

let { checkboxes }: { checkboxes: boolean } = $props();
</script>

<TreeView label="Files" nodes={FILES} selectionMode="multiple" {checkboxes} />
<button type="button">After</button>
