<!-- Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 481578189b598ce5 -->
<script lang="ts">
import { type SidebarFooterProps } from "./types.ts";

let { children, child, class: className, ...rest }: SidebarFooterProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-sidebar__footer", className] } })}
{:else}
  <div {...rest} class={["wui-sidebar__footer", className]}>
    {@render children?.()}
  </div>
{/if}
