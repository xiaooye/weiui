<!-- A prompt that records each send and streams until stopped or finished; suggestions go in it. -->
<script lang="ts">
import type { PromptSuggestionAction } from "@weiui/core/ai";
import {
  AiProvider,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
  PromptSuggestions,
} from "../../../../ai.ts";
import Sent from "./Sent.svelte";

let { suggestions }: { suggestions?: PromptSuggestionAction } = $props();

const SUGGESTIONS = [
  { value: "plan", label: "Plan a trip" },
  { value: "explain", label: "Explain a concept" },
];
let sent: string[] = $state([]);
let streaming = $state(false);
let stopped = $state(false);
const send = (text: string) => {
  sent = [...sent, text];
  streaming = true;
  stopped = false;
};
const stop = () => {
  streaming = false;
  stopped = true;
};
</script>

<AiProvider>
  <PromptInput {streaming} onSubmit={send} onStop={stop}>
    <PromptInputTextarea />
    {#if suggestions !== undefined}
      <PromptSuggestions items={SUGGESTIONS} action={suggestions} />
    {/if}
    <PromptInputToolbar>
      <PromptInputSubmit />
    </PromptInputToolbar>
  </PromptInput>
  <Sent {sent} />
  {#if stopped}
    <div role="status">Stopped</div>
  {/if}
  <button type="button" onclick={() => (streaming = false)}>Finish response</button>
</AiProvider>
