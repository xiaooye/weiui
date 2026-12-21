<script lang="ts">
import type { PromptTriggerDefinition } from "@weiui/core/ai";
import {
  AiProvider,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptTrigger,
  PromptTriggerPopup,
} from "../../../../ai.ts";
import Sent from "./Sent.svelte";

const triggers: readonly PromptTriggerDefinition[] = [
  {
    char: "/",
    kind: "command",
    label: "Commands",
    items: [
      { value: "summarize", label: "summarize", description: "Summarize the conversation" },
      { value: "translate", label: "translate" },
      { value: "shorten", label: "shorten" },
    ],
  },
  {
    char: "@",
    kind: "mention",
    label: "People",
    items: [
      { value: "ada", label: "Ada Lovelace" },
      { value: "alan", label: "Alan Turing" },
      { value: "grace", label: "Grace Hopper" },
    ],
  },
];
let sent: string[] = $state([]);
</script>

<AiProvider>
  <PromptTrigger {triggers}>
    <PromptInput onSubmit={(text) => (sent = [...sent, text])}>
      <PromptInputTextarea />
      <PromptTriggerPopup />
      <PromptInputToolbar>
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  </PromptTrigger>
  <Sent {sent} />
</AiProvider>
