<!-- Generated from packages/core/src/blueprint/components/ai/prompt-trigger.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated c699942ab02c7e94 -->
<!--
@component
The list's status, outside the listbox: "No matches", "Loading"; hidden while there are items.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { PromptTriggerContext } from "./context.ts";
import { type PromptTriggerEmptyProps } from "./types.ts";

let { children, class: className, ...rest }: PromptTriggerEmptyProps = $props();
const root = PromptTriggerContext.get("PromptTriggerEmpty");
</script>

<div {...partProps(root.controller.getStatusProps(), rest)} class={[className]}>
  {#if children}
    {@render children()}
  {:else}
    {root.controller.getStatusText()}
  {/if}
</div>
