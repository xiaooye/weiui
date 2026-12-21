<!-- Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 4399078b2e4efd1c -->
<!--
@component
The file's name: what the progress bar is named by.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { PromptAttachmentContext, PromptAttachmentsContext } from "./context.ts";
import { type PromptAttachmentNameProps } from "./types.ts";

let { children, class: className, ...rest }: PromptAttachmentNameProps = $props();
const root = PromptAttachmentsContext.get("PromptAttachmentName");
const promptAttachment = PromptAttachmentContext.get("PromptAttachmentName");
</script>

<span
  {...partProps(root.controller.getItemNameProps(promptAttachment.attachment?.id), rest)}
  class={[className]}
>
  {#if children}
    {@render children()}
  {:else}
    {promptAttachment.attachment?.name}
  {/if}
</span>
