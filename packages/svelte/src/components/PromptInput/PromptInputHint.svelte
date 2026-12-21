<!-- Generated from packages/core/src/blueprint/components/ai/prompt-input.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ae9bacb80adc637e -->
<!--
@component
How to send, visually hidden: the textarea's description ("Enter to send, Shift+Enter for a new line"). The textarea renders it; render it yourself only with `hint` false on the textarea.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { PromptInputContext } from "./context.ts";
import { type PromptInputHintProps } from "./types.ts";

let { children, class: className, ...rest }: PromptInputHintProps = $props();
const root = PromptInputContext.get("PromptInputHint");
</script>

<div {...partProps(root.controller.getHintProps(), rest)} class={["wui-sr-only", className]}>
  {#if children}
    {@render children()}
  {:else}
    {root.controller.getHintText()}
  {/if}
</div>
