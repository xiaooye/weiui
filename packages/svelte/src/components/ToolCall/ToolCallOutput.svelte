<!-- Generated from packages/core/src/blueprint/components/ai/tool-call.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated a975d5db604bbf3f -->
<!--
@component
The result, or the error, as text: never Markdown, never HTML. Nothing when there is none.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { ToolCallContext } from "./context.ts";
import { type ToolCallOutputProps } from "./types.ts";

let { headingLevel = 4, class: className, ...rest }: ToolCallOutputProps = $props();
const root = ToolCallContext.get("ToolCallOutput");
</script>

{#if root.controller.getOutputText() !== undefined}
  <section {...partProps(root.controller.getOutputProps(), rest)} class={[className]}>
    <svelte:element
      this={`h${headingLevel}`}
      {...partProps(root.controller.getOutputLabelProps())}
    >
      {root.controller.getOutputLabel()}
    </svelte:element><pre {...partProps(root.controller.getOutputValueProps())}>{root.controller.getOutputText()?.text}</pre>
  </section>
{/if}
