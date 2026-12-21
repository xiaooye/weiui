<!-- Generated from packages/core/src/blueprint/components/ai/prompt-attachments.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 3c33a00e9aa30dc9 -->
<!--
@component
The "Attach files" button, and the file picker's hidden input beside it.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { PromptAttachmentsContext } from "./context.ts";
import { type PromptAttachmentsPickProps } from "./types.ts";

let { children, class: className, style, ...rest }: PromptAttachmentsPickProps = $props();
const root = PromptAttachmentsContext.get("PromptAttachmentsPick");
let pickElement: HTMLElement | null = $state(null);
</script>

<button
  {...partProps(root.controller.getPickProps(), { ...rest, style })}
  bind:this={pickElement}
  class={[className]}
  {@attach diagnosed({"name":"PromptAttachmentsPick","visible":"PromptAttachmentsPick"})}
>
  {#if children}
    {@render children()}
  {:else}
    <Glyph name="attach" />
  {/if}
</button><input {...partProps(root.controller.getInputProps(), { style })} class={[className]} />
