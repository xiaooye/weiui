<!-- Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f2b23c32ee44369a -->
<!--
@component
Why the upload failed (its `error`, else "Upload failed"): the item's description.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { PromptAttachmentContext, PromptAttachmentsContext } from "./context.ts";
import { type PromptAttachmentErrorProps } from "./types.ts";

let { children, class: className, ...rest }: PromptAttachmentErrorProps = $props();
const root = PromptAttachmentsContext.get("PromptAttachmentError");
const promptAttachment = PromptAttachmentContext.get("PromptAttachmentError");
</script>

<div
  {...partProps(root.controller.getItemErrorProps(promptAttachment.attachment?.id), rest)}
  class={[className]}
>
  {#if children}
    {@render children()}
  {:else}
    {root.controller.getErrorText(promptAttachment.attachment?.id)}
  {/if}
</div>
