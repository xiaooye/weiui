<!-- Generated from packages/core/src/blueprint/components/ai/code-block.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated c13bd914c4457195 -->
<!--
@component
The code, one line per `span`; a focusable, named region while it overflows without wrapping.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { useMeasure } from "../../binding/page.svelte.ts";
import { CodeBlockContext } from "./context.ts";
import { type CodeBlockCodeProps } from "./types.ts";

let { class: className, ...rest }: CodeBlockCodeProps = $props();
const root = CodeBlockContext.get("CodeBlockCode");
let codeElement: HTMLElement | null = $state(null);
useMeasure(() => codeElement, "overflow", {
  into: (reading) => root.controller.measured(reading),
  resize: true,
});
</script>

<pre
  {...partProps(root.controller.getCodeProps(), rest)}
  bind:this={codeElement}
  class={[className]}
><code>{#each root.controller.getLines() as line, at (line?.key)}<span {...partProps(root.controller.getLineProps(at))}>{#if line?.tokens !== undefined}{#each line?.tokens ?? [] as token (token?.key)}<span {...partProps(root.controller.getTokenProps(token))}>{token?.text}</span>{/each}{:else}{line?.text}{/if}</span>{#if at < (root.controller.getLines()?.length - 1)}{"\n"}{/if}{/each}</code></pre>
