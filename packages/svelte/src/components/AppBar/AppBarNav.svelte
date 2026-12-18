<!-- Generated from packages/core/src/blueprint/components/app-bar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated b9d5471849f1abe5 -->
<!--
@component
Its navigation: name it with `aria-label`.
-->
<script lang="ts">
import { type AppBarNavProps } from "./types.ts";

let { children, child, class: className, ...rest }: AppBarNavProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-app-bar__nav", className] } })}
{:else}
  <nav {...rest} class={["wui-app-bar__nav", className]}>
    {@render children?.()}
  </nav>
{/if}
