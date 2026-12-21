<!-- Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 95e9711bdfc7eab4 -->
<script lang="ts">
import { type DrawerFooterProps } from "./types.ts";

let { children, child, class: className, ...rest }: DrawerFooterProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-drawer__footer", className] } })}
{:else}
  <div {...rest} class={["wui-drawer__footer", className]}>
    {@render children?.()}
  </div>
{/if}
