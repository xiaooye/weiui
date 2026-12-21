<!-- Generated from packages/core/src/blueprint/components/ai/code-block.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 1702e7704a474d7d -->
<!--
@component
The language's name; nothing when the block has none.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { CodeBlockContext } from "./context.ts";
import { type CodeBlockLanguageProps } from "./types.ts";

let { children, class: className, ...rest }: CodeBlockLanguageProps = $props();
const root = CodeBlockContext.get("CodeBlockLanguage");
</script>

{#if children !== undefined || (root.controller.getLanguage() !== undefined)}
  <span {...partProps(root.controller.getLanguageProps(), rest)} class={[className]}>
    {#if children}
      {@render children()}
    {:else}
      {root.controller.getLanguage()}
    {/if}
  </span>
{/if}
