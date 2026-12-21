<script lang="ts">
import { AiProvider, ToolCall } from "../../../../ai.ts";

let failed = $state(false);
</script>

<AiProvider>
  <ToolCall
    name="get_weather"
    title="Get weather"
    status={failed ? "failed" : "succeeded"}
    input={{ city: "Paris" }}
    output="<b>21°C</b> sunny"
    error={failed ? "Service unavailable" : undefined}
  />
  <button type="button" onclick={() => (failed = true)}>Fail tool</button>
</AiProvider>
