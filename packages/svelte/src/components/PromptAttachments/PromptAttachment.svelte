<!-- Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 7b56324a768fa4bc -->
<!--
@component
One attachment, described by its error once it fails. By default: its name, its progress while uploading, its error and Retry when it failed, and Remove.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { PromptAttachmentContext, PromptAttachmentsContext } from "./context.ts";
import PromptAttachmentError from "./PromptAttachmentError.svelte";
import PromptAttachmentName from "./PromptAttachmentName.svelte";
import PromptAttachmentProgress from "./PromptAttachmentProgress.svelte";
import PromptAttachmentRemove from "./PromptAttachmentRemove.svelte";
import PromptAttachmentRetry from "./PromptAttachmentRetry.svelte";
import { type PromptAttachmentProps } from "./types.ts";

let { attachment, children, class: className, ...rest }: PromptAttachmentProps = $props();
const root = PromptAttachmentsContext.get("PromptAttachment");
PromptAttachmentContext.set({
  get attachment() {
    return attachment;
  },
});
</script>

<li {...partProps(root.controller.getItemProps(attachment?.id), rest)} class={[className]}>
  {#if children}
    {@render children()}
  {:else}
    <PromptAttachmentName />{#if attachment?.status === "uploading"}
      <PromptAttachmentProgress />
    {/if}{#if attachment?.status === "error"}
      <PromptAttachmentError /><PromptAttachmentRetry />
    {/if}<PromptAttachmentRemove />
  {/if}
</li>
