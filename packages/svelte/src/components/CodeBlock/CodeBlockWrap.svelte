<!-- Generated from packages/core/src/blueprint/components/ai/code-block.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated b97a729b2e226a3d -->
<!--
@component
A toggle button: wrap long lines, or scroll them.
-->
<script lang="ts">
import { AI_STRINGS } from "@weiui/core/ai";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { CodeBlockContext } from "./context.ts";
import { type CodeBlockWrapProps } from "./types.ts";

let { children, class: className, ...rest }: CodeBlockWrapProps = $props();
const env = useConfig();
const root = CodeBlockContext.get("CodeBlockWrap");
</script>

<button
  {...partProps(root.controller.getWrapProps(), rest)}
  class={[className]}
  {@attach diagnosed({"name":"CodeBlockWrap"})}
>
  {#if children}
    {@render children()}
  {:else}
    {stringsOf(env, "ai", AI_STRINGS)?.["codeBlock.wrap"]}
  {/if}
</button>
