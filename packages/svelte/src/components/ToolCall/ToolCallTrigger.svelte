<!-- Generated from packages/core/src/blueprint/components/ai/tool-call.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 97f320911eb02770 -->
<!--
@component
The disclosure button: its name says the tool, its summary and its status. Its content replaces them.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { ToolCallContext } from "./context.ts";
import ToolCallStatus from "./ToolCallStatus.svelte";
import { type ToolCallTriggerProps } from "./types.ts";

let { children, class: className, ...rest }: ToolCallTriggerProps = $props();
const root = ToolCallContext.get("ToolCallTrigger");
</script>

<button
  {...partProps(root.controller.getTriggerProps(), rest)}
  class={[className]}
  {@attach diagnosed({"name":"ToolCallTrigger","visible":"ToolCallTrigger"})}
>
  {#if children}
    {@render children()}
  {:else}
    <span {...partProps(root.controller.getNameProps())}>
      {root.controller.getName()}
    </span>{#if !(root.controller.getSummary() === "")}
      {" "}<span {...partProps(root.controller.getSummaryProps())}>
        {root.controller.getSummary()}
      </span>
    {/if}{" "}<ToolCallStatus />
  {/if}
</button>
