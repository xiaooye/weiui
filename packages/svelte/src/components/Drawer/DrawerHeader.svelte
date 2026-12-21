<!-- Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 73d3d86d2e88a876 -->
<script lang="ts">
import { type DrawerHeaderProps } from "./types.ts";

let { children, child, class: className, ...rest }: DrawerHeaderProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-drawer__header", className] } })}
{:else}
  <div {...rest} class={["wui-drawer__header", className]}>
    {@render children?.()}
  </div>
{/if}
