<!-- Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 0d6cc99accd41589 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { SidebarContext } from "./context.ts";
import { type SidebarGroupProps } from "./types.ts";

let { children, child, class: className, ...rest }: SidebarGroupProps = $props();
const root = SidebarContext.get("SidebarGroup");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getGroupProps(), rest), class: ["wui-sidebar__group", className] } })}
{:else}
  <div
    {...partProps(root.controller.getGroupProps(), rest)}
    class={["wui-sidebar__group", className]}
  >
    {@render children?.()}
  </div>
{/if}
