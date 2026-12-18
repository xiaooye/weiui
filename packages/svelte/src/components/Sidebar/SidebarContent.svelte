<!-- Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated a5e368501e1b98c6 -->
<script lang="ts">
import { type SidebarContentProps } from "./types.ts";

let { children, child, class: className, ...rest }: SidebarContentProps = $props();
</script>

{#if child}
  {@render child({ props: { ...rest, class: ["wui-sidebar__content", className] } })}
{:else}
  <div {...rest} class={["wui-sidebar__content", className]}>
    {@render children?.()}
  </div>
{/if}
