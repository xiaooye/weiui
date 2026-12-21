<!-- Generated from packages/core/src/blueprint/components/ai/reasoning.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 7e7d6fa1231d208c -->
<!--
@component
The reasoning, rendered only while open; busy while it streams.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { ReasoningContext } from "./context.ts";
import { type ReasoningContentProps } from "./types.ts";

let { children, class: className, ...rest }: ReasoningContentProps = $props();
const root = ReasoningContext.get("ReasoningContent");
</script>

{#if root.controller.isOpen()}
  <div {...partProps(root.controller.getContentProps(), rest)} class={[className]}>
    {@render children?.()}{#if !root.controller.getRedactedProps()?.attributes?.hidden}
      <p {...partProps(root.controller.getRedactedProps())}>
        {root.controller.getRedactedText()}
      </p>
    {/if}
  </div>
{/if}
