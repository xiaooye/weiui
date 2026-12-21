<script lang="ts">
import { AiProvider, WorkingStatus } from "../../../../ai.ts";

let label = $state("Reading files");
</script>

<AiProvider>
  <WorkingStatus {label} showElapsed />
  <button type="button" onclick={() => (label = "Running tests")}>Next step</button>
</AiProvider>
