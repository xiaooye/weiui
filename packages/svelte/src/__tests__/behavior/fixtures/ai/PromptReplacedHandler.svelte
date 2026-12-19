<!-- A prompt whose `onSubmit` the page's state picks: "first", then "second" once replaced. -->
<script lang="ts">
import {
  AiProvider,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "../../../../ai.ts";
import Sent from "./Sent.svelte";

let sent: string[] = $state([]);
let replaced = $state(false);
const by = (name: string) => (text: string) => {
  sent = [...sent, `${name}: ${text}`];
};
const first = by("first");
const second = by("second");
const handler = $derived(replaced ? second : first);
</script>

<AiProvider>
  <PromptInput onSubmit={handler}>
    <PromptInputTextarea />
    <PromptInputToolbar>
      <PromptInputSubmit />
    </PromptInputToolbar>
  </PromptInput>
  <button type="button" onclick={() => (replaced = true)}>Replace handler</button>
  <Sent {sent} />
</AiProvider>
