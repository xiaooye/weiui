<!-- Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 00c333fe39093e57 -->
<!--
@component
The attachments, a named list; nothing while there are none.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { PromptAttachmentsContext } from "./context.ts";
import PromptAttachment from "./PromptAttachment.svelte";
import { type PromptAttachmentsListProps } from "./types.ts";

let { children, class: className, ...rest }: PromptAttachmentsListProps = $props();
const root = PromptAttachmentsContext.get("PromptAttachmentsList");
</script>

{#if !(root.controller.getAttachments()?.length === 0)}
  <ul {...partProps(root.controller.getListProps(), rest)} class={[className]}>
    {#if children}
      {@render children()}
    {:else}
      {#each root.controller.getAttachments() as attachment (attachment?.id)}
        <PromptAttachment attachment={attachment} />
      {/each}
    {/if}
  </ul>
{/if}
