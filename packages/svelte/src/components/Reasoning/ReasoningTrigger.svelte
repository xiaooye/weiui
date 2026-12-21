<!-- Generated from packages/core/src/blueprint/components/ai/reasoning.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 8284e3f991dde67b -->
<!--
@component
Named "Thinking" while it streams, "Thought for 12 seconds" once done; the ticking count is for the eye.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { ReasoningContext } from "./context.ts";
import { type ReasoningTriggerProps } from "./types.ts";

let { class: className, ...rest }: ReasoningTriggerProps = $props();
const root = ReasoningContext.get("ReasoningTrigger");
</script>

<button
  {...partProps(root.controller.getTriggerProps(), rest)}
  class={[className]}
  {@attach diagnosed({"name":"ReasoningTrigger","visible":"ReasoningTrigger"})}
>
  {root.controller.getLabel()}{#if !(root.controller.getElapsedText() === "")}
    {" "}<span {...partProps(root.controller.getElapsedProps())}>
      {root.controller.getElapsedText()}
    </span>
  {/if}
</button>
