<!-- Generated from packages/core/src/blueprint/components/ai/tool-call.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated cca66bc59317ab35 -->
<!--
@component
Where the approval (the consumer's Confirmation) goes: outside the content, visible while the call awaits approval only.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { ToolCallContext } from "./context.ts";
import { type ToolCallApprovalProps } from "./types.ts";

let { children, child, class: className, ...rest }: ToolCallApprovalProps = $props();
const root = ToolCallContext.get("ToolCallApproval");
</script>

{#if root.controller.needsApproval()}
  {#if child}
    {@render child({ props: { ...partProps(root.controller.getApprovalProps(), rest), class: [className] } })}
  {:else}
    <div {...partProps(root.controller.getApprovalProps(), rest)} class={[className]}>
      {@render children?.()}
    </div>
  {/if}
{/if}
