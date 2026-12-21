<!-- Generated from packages/core/src/blueprint/components/alert.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 4c416467ee70ef64 -->
<!--
@component
What it says.
-->
<script lang="ts">
import { type AlertDescriptionProps } from "./types.ts";

let { children, child, class: className, ...rest }: AlertDescriptionProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-alert__description", className] } })}
{:else}
  <p {...rest} class={["wui-alert__description", className]}>
    {@render children?.()}
  </p>
{/if}
