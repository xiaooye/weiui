<!-- A prompt given no `onSubmit`: it sends as a form without a handler does. -->
<script lang="ts">
import {
  AiProvider,
  PromptInput,
  type PromptInputProps,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "../../../../ai.ts";

let props: Omit<PromptInputProps, "children"> = $props();
</script>

<AiProvider>
  <PromptInput {...props}>
    <PromptInputTextarea />
    <PromptInputToolbar>
      <PromptInputSubmit />
    </PromptInputToolbar>
  </PromptInput>
</AiProvider>
