<!-- Generated from packages/core/src/blueprint/components/ai/prompt-input.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 28157ffe04519166 -->
<!--
@component
The row under the textarea: attach and voice at its start, Send/Stop at its end.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { PromptInputContext } from "./context.ts";
import { type PromptInputToolbarProps } from "./types.ts";

let { children, child, class: className, ...rest }: PromptInputToolbarProps = $props();
const root = PromptInputContext.get("PromptInputToolbar");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getToolbarProps(), rest), class: [className] } })}
{:else}
  <div {...partProps(root.controller.getToolbarProps(), rest)} class={[className]}>
    {@render children?.()}
  </div>
{/if}
