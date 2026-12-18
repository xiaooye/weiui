<script lang="ts">
import { TreeView } from "../../../../index.ts";
import { FILES } from "./files.ts";

let selected: string | undefined = $state();
</script>

<TreeView label="Files" nodes={FILES} bind:selected />
<button type="button">After</button>
