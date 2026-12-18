<!-- Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 4d94d780acd9001d -->
<!--
@component
"Retry {name}", on a failed upload. Once it goes, focus goes to the item's Remove.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { PromptAttachmentContext, PromptAttachmentsContext } from "./context.ts";
import { type PromptAttachmentRetryProps } from "./types.ts";

let { children, class: className, ...rest }: PromptAttachmentRetryProps = $props();
const root = PromptAttachmentsContext.get("PromptAttachmentRetry");
const promptAttachment = PromptAttachmentContext.get("PromptAttachmentRetry");
</script>

<button
  {...partProps(root.controller.getItemRetryProps(promptAttachment.attachment?.id), rest)}
  class={[className]}
>
  {#if children}
    {@render children()}
  {:else}
    <Glyph name="retry" />
  {/if}
</button>
