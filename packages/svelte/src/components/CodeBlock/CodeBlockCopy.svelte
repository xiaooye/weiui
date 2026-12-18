<!-- Generated from packages/core/src/blueprint/components/ai/code-block.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 21c57accd40ce863 -->
<!--
@component
Named "Copy code" throughout; its visible label says "Copied" for a moment.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { CodeBlockContext } from "./context.ts";
import { type CodeBlockCopyProps } from "./types.ts";

let { children, class: className, ...rest }: CodeBlockCopyProps = $props();
const root = CodeBlockContext.get("CodeBlockCopy");
</script>

<button {...partProps(root.controller.getCopyProps(), rest)} class={[className]}>
  {#if children}
    {@render children()}
  {:else}
    {root.controller.getCopyLabel()}
  {/if}
</button>
