<!-- Generated from packages/core/src/blueprint/components/ai/code-block.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated b6d81f0e5fa7baf7 -->
<!--
@component
Named by what it shows: "Copy code", and "Copied" for a moment after copying.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { CodeBlockContext } from "./context.ts";
import { type CodeBlockCopyProps } from "./types.ts";

let { children, class: className, ...rest }: CodeBlockCopyProps = $props();
const root = CodeBlockContext.get("CodeBlockCopy");
</script>

<button
  {...partProps(root.controller.getCopyProps(), rest)}
  class={[className]}
  {@attach diagnosed({"name":"CodeBlockCopy","visible":"CodeBlockCopy"})}
>
  {#if children}
    {@render children()}
  {:else}
    {root.controller.getCopyLabel()}
  {/if}
</button>
