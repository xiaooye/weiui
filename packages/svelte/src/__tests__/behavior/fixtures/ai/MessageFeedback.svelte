<script lang="ts">
import { AiProvider, MessageFeedback } from "../../../../ai.ts";
</script>

<AiProvider>
  <MessageFeedback
    reasons={[
      { value: "wrong", label: "Not accurate" },
      { value: "long", label: "Too long" },
    ]}
  />
  <button type="button">After</button>
</AiProvider>
