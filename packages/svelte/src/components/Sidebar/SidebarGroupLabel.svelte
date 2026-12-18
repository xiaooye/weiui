<!-- Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ccf801f592cc01e4 -->
<script lang="ts">
import { type SidebarGroupLabelProps } from "./types.ts";

let { children, child, class: className, ...rest }: SidebarGroupLabelProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-sidebar__group-label", className] } })}
{:else}
  <div {...rest} class={["wui-sidebar__group-label", className]}>
    {@render children?.()}
  </div>
{/if}
