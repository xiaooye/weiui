<!-- Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 2d4b223814c67c32 -->
<!--
@component
"Remove {name}". Focus then goes to the next item's Remove, else the previous one's, else Attach.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { PromptAttachmentContext, PromptAttachmentsContext } from "./context.ts";
import { type PromptAttachmentRemoveProps } from "./types.ts";

let { children, class: className, ...rest }: PromptAttachmentRemoveProps = $props();
const root = PromptAttachmentsContext.get("PromptAttachmentRemove");
const promptAttachment = PromptAttachmentContext.get("PromptAttachmentRemove");
</script>

<button
  {...partProps(root.controller.getItemRemoveProps(promptAttachment.attachment?.id), rest)}
  class={[className]}
  {@attach diagnosed({"name":"PromptAttachmentRemove","visible":"PromptAttachmentRemove"})}
>
  {#if children}
    {@render children()}
  {:else}
    <Glyph name="remove" />
  {/if}
</button>
