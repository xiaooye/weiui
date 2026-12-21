<script lang="ts">
import { AiProvider, ToolCall } from "../../../../ai.ts";
</script>

<AiProvider>
  <ToolCall
    name="read_log"
    title="Read log"
    status="succeeded"
    defaultOpen
    maxChars={100}
    output={"x".repeat(500)}
  />
</AiProvider>
