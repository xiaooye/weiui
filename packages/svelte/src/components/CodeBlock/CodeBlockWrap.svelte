<!-- Generated from packages/core/src/blueprint/components/ai/code-block.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 8aa767da70c4eca5 -->
<!--
@component
A toggle button: wrap long lines, or scroll them.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { CodeBlockContext } from "./context.ts";
import { type CodeBlockWrapProps } from "./types.ts";

let { children, class: className, ...rest }: CodeBlockWrapProps = $props();
const env = useWeiUI();
const root = CodeBlockContext.get("CodeBlockWrap");
</script>

<button {...partProps(root.controller.getWrapProps(), rest)} class={[className]}>
  {#if children}
    {@render children()}
  {:else}
    {env.strings("ai")?.["codeBlock.wrap"]}
  {/if}
</button>
