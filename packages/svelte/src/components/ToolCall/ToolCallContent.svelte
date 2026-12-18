<!-- Generated from packages/core/src/blueprint/components/ai/tool-call.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 4e188d8453593f23 -->
<!--
@component
Input and output (its content replaces them), rendered only while open. After them, when either was shortened, a note and "Show all".
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { ToolCallContext } from "./context.ts";
import ToolCallInput from "./ToolCallInput.svelte";
import ToolCallOutput from "./ToolCallOutput.svelte";
import { type ToolCallContentProps } from "./types.ts";

let { children, class: className, ...rest }: ToolCallContentProps = $props();
const root = ToolCallContext.get("ToolCallContent");
</script>

{#if root.controller.isOpen()}
  <div {...partProps(root.controller.getContentProps(), rest)} class={[className]}>
    {#if children}
      {@render children()}
    {:else}
      <ToolCallInput /><ToolCallOutput />
    {/if}{#if !root.controller.getShowAllProps()?.attributes?.hidden}
      <p {...partProps(root.controller.getTruncatedProps())}>
        {root.controller.getTruncatedText()}
      </p><button {...partProps(root.controller.getShowAllProps())}>
        {root.controller.getShowAllLabel()}
      </button>
    {/if}
  </div>
{/if}
