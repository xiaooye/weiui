<!-- Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ea13263b430a03a0 -->
<script lang="ts">
import { type SidebarHeaderProps } from "./types.ts";

let { children, child, class: className, ...rest }: SidebarHeaderProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-sidebar__header", className] } })}
{:else}
  <div {...rest} class={["wui-sidebar__header", className]}>
    {@render children?.()}
  </div>
{/if}
