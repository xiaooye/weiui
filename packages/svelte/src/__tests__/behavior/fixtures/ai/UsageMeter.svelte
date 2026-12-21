<script lang="ts">
import { AiProvider, UsageMeter } from "../../../../ai.ts";

let used = $state(150_000);
</script>

<AiProvider>
  <UsageMeter {used} max={200000} label="Context used" />
  <button type="button" onclick={() => (used = 170000)}>Use more</button>
</AiProvider>
