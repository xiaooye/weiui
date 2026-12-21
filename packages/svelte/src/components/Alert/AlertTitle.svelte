<!-- Generated from packages/core/src/blueprint/components/alert.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 0f1ca9d3262f4ee1 -->
<!--
@component
Its title.
-->
<script lang="ts">
import { type AlertTitleProps } from "./types.ts";

let { children, child, class: className, ...rest }: AlertTitleProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-alert__title", className] } })}
{:else}
  <h5 {...rest} class={["wui-alert__title", className]}>
    {@render children?.()}
  </h5>
{/if}
