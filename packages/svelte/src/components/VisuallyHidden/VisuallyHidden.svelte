<!-- Generated from packages/core/src/blueprint/components/visually-hidden.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated e8321bc77cbb869f -->
<!--
@component
Read by assistive technology, and not shown.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type VisuallyHiddenProps } from "./types.ts";

let { children, child, class: className, ...rest }: VisuallyHiddenProps = $props();
</script>

{#if child}
  {@render child({ props: { ...semanticPart("visually-hidden", "root"), ...rest, class: ["wui-sr-only", className] } })}
{:else}
  <span {...semanticPart("visually-hidden", "root")} {...rest} class={["wui-sr-only", className]}>
    {@render children?.()}
  </span>
{/if}
