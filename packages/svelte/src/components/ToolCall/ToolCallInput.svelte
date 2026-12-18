<!-- Generated from packages/core/src/blueprint/components/ai/tool-call.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 74893c836fe71921 -->
<!--
@component
The arguments, as text: never Markdown, never HTML. Nothing when there are none.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { ToolCallContext } from "./context.ts";
import { type ToolCallInputProps } from "./types.ts";

let { headingLevel = 4, class: className, ...rest }: ToolCallInputProps = $props();
const root = ToolCallContext.get("ToolCallInput");
</script>

{#if root.controller.getInputText() !== undefined}
  <section {...partProps(root.controller.getInputProps(), rest)} class={[className]}>
    <svelte:element
      this={`h${headingLevel}`}
      {...partProps(root.controller.getInputLabelProps())}
    >
      {root.controller.getInputLabel()}
    </svelte:element><pre {...partProps(root.controller.getInputValueProps())}>{root.controller.getInputText()?.text}</pre>
  </section>
{/if}
