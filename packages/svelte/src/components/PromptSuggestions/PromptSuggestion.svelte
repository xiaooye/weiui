<!-- Generated from packages/core/src/blueprint/components/ai/prompt-suggestions.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f417816c6fc2b3f0 -->
<!--
@component
One suggestion's button; its label by default.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { PromptSuggestionsContext } from "./context.ts";
import { type PromptSuggestionProps } from "./types.ts";

let { index, children, class: className, ...rest }: PromptSuggestionProps = $props();
const root = PromptSuggestionsContext.get("PromptSuggestion");
</script>

<button
  {...partProps(root.controller.getItemProps(index), rest)}
  class={[className]}
  {@attach diagnosed({"name":"PromptSuggestion","visible":"PromptSuggestion"})}
>
  {#if children}
    {@render children()}
  {:else}
    {root.controller.getItem(index)?.label}
  {/if}
</button>
