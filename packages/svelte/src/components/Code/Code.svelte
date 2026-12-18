<!-- Generated from packages/core/src/blueprint/components/code.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 8aa07fa6ed176fc0 -->
<!--
@component
Code: inline, or as a block of its own.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type CodeProps } from "./types.ts";

let { inline = true, children, class: className, style, ...rest }: CodeProps = $props();
let codeElement: HTMLElement | null = $state(null);
</script>

{#if inline}
  <code
    {...semanticPart("code", "root")}
    {...{ ...rest, style }}
    bind:this={codeElement}
    class={["wui-code", className]}
  >
    {@render children?.()}
  </code>
{:else}
  <pre {...semanticPart("code", "root")} {...{ style }} class={["wui-code-block", className]}><code {...rest} bind:this={codeElement}>{@render children?.()}</code></pre>
{/if}
