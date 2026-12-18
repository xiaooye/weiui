<!-- Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 4293dc647584e26b -->
<!--
@component
What the prompt shows while files are dragged over it; hidden from assistive technology.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { PromptAttachmentsContext } from "./context.ts";
import { type PromptAttachmentsDropOverlayProps } from "./types.ts";

let { children, class: className, ...rest }: PromptAttachmentsDropOverlayProps = $props();
const root = PromptAttachmentsContext.get("PromptAttachmentsDropOverlay");
</script>

<div {...partProps(root.controller.getDropOverlayProps(), rest)} class={[className]}>
  {#if children}
    {@render children()}
  {:else}
    {root.controller.getDropText()}
  {/if}
</div>
