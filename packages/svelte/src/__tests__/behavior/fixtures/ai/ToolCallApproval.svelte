<script lang="ts">
import { AiProvider, Confirmation, ToolCall } from "../../../../ai.ts";
</script>

<AiProvider>
  <ToolCall name="delete_files" title="Delete files" status="awaiting-approval" input={{ count: 3 }}>
    {#snippet approval()}
      <Confirmation title="Delete 3 files?" status="pending" onApprove={() => {}} onDeny={() => {}} />
    {/snippet}
  </ToolCall>
</AiProvider>
