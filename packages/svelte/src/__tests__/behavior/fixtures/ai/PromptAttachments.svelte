<script lang="ts">
import type { PromptAttachment } from "@weiui/core/ai";
import {
  AiProvider,
  PromptAttachments,
  PromptAttachmentsDropOverlay,
  PromptAttachmentsList,
  PromptAttachmentsPick,
  PromptAttachmentsRejections,
  PromptInput,
  PromptInputSubmit,
  PromptInputTextarea,
  PromptInputToolbar,
} from "../../../../ai.ts";
import Sent from "./Sent.svelte";

let sent: string[] = $state([]);
let attachments: readonly PromptAttachment[] = $state([]);
const uploading = (each: PromptAttachment): PromptAttachment => ({
  ...each,
  status: "uploading",
  progress: 40,
  error: undefined,
});
const accepted = (added: readonly PromptAttachment[]) => {
  const ids = new Set(added.map((each) => each.id));
  attachments = attachments.map((each) => (ids.has(each.id) ? uploading(each) : each));
};
const retry = (id: string) => {
  attachments = attachments.map((each) => (each.id === id ? uploading(each) : each));
};
const failUploads = () => {
  attachments = attachments.map((each) =>
    each.status === "uploading" ? { ...each, status: "error", error: "Network lost" } : each,
  );
};
</script>

<AiProvider>
  <PromptAttachments
    accept="image/*,text/plain"
    maxSize={1024 * 1024}
    maxFiles={3}
    bind:attachments
    onFilesAccepted={accepted}
    onRetry={retry}
  >
    <PromptInput onSubmit={(text) => (sent = [...sent, text])}>
      <PromptAttachmentsList />
      <PromptAttachmentsRejections />
      <PromptInputTextarea />
      <PromptAttachmentsDropOverlay />
      <PromptInputToolbar>
        <PromptAttachmentsPick />
        <PromptInputSubmit />
      </PromptInputToolbar>
    </PromptInput>
  </PromptAttachments>
  <button type="button" onclick={failUploads}>Fail uploads</button>
  <Sent {sent} />
</AiProvider>
