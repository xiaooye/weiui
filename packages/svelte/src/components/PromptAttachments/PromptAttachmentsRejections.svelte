<!-- Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated c19a6dc3e172b7f6 -->
<!--
@component
Why the latest files were turned away, as text (they were also announced); nothing otherwise.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { PromptAttachmentsContext } from "./context.ts";
import { type PromptAttachmentsRejectionsProps } from "./types.ts";

let { class: className, ...rest }: PromptAttachmentsRejectionsProps = $props();
const root = PromptAttachmentsContext.get("PromptAttachmentsRejections");
</script>

{#if !(root.controller.getRejectionMessages()?.length === 0)}
  <div {...partProps(root.controller.getRejectionsProps(), rest)} class={[className]}>
    {#each root.controller.getRejectionMessages() as message (message)}
      <p>
        {message}
      </p>
    {/each}
  </div>
{/if}
