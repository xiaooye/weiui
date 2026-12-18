<script lang="ts">
import { SpeedDial, SpeedDialAction } from "../../../../index.ts";

let { trigger }: { trigger: "click" | "hover" } = $props();
let last = $state("none");
</script>

<SpeedDial label="Quick actions" {trigger}>
  {#each ["Share", "Print", "Download"] as label (label)}
    <SpeedDialAction {label} onclick={() => (last = label)}>{label.charAt(0)}</SpeedDialAction>
  {/each}
</SpeedDial>
<p role="status">Last action: {last}</p>
<button type="button">Elsewhere</button>
