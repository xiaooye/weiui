<!-- Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 709f5a911dcd125f -->
<!--
@component
The upload's progress bar, read as "Uploading {name}, {percent}%".
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { PromptAttachmentContext, PromptAttachmentsContext } from "./context.ts";
import { type PromptAttachmentProgressProps } from "./types.ts";

let { children, child, class: className, ...rest }: PromptAttachmentProgressProps = $props();
const root = PromptAttachmentsContext.get("PromptAttachmentProgress");
const promptAttachment = PromptAttachmentContext.get("PromptAttachmentProgress");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getItemProgressProps(promptAttachment.attachment?.id), rest), class: [className] } })}
{:else}
  <div
    {...partProps(root.controller.getItemProgressProps(promptAttachment.attachment?.id), rest)}
    class={[className]}
  >
    {@render children?.()}
  </div>
{/if}
