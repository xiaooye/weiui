<!-- Generated from packages/core/src/blueprint/components/app-bar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 9d0b1c33e724ef50 -->
<!--
@component
Its brand.
-->
<script lang="ts">
import { type AppBarBrandProps } from "./types.ts";

let { children, child, class: className, ...rest }: AppBarBrandProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-app-bar__brand", className] } })}
{:else}
  <div {...rest} class={["wui-app-bar__brand", className]}>
    {@render children?.()}
  </div>
{/if}
