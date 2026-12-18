<script lang="ts">
import { AiProvider, Reasoning, ReasoningContent, ReasoningTrigger } from "../../../../ai.ts";

let done = $state(false);
</script>

<AiProvider>
  <Reasoning streaming={!done} duration={done ? 12000 : undefined}>
    <ReasoningTrigger />
    <ReasoningContent>
      <p>Considering the options.{done ? " Settled on one." : ""}</p>
    </ReasoningContent>
  </Reasoning>
  <button type="button" onclick={() => (done = true)}>Finish thinking</button>
</AiProvider>
