<!-- Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 993ba879ec542610 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { SidebarContext } from "./context.ts";
import { type SidebarHeaderProps } from "./types.ts";

let { children, child, class: className, ...rest }: SidebarHeaderProps = $props();
const root = SidebarContext.get("SidebarHeader");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getHeaderProps(), rest), class: ["wui-sidebar__header", className] } })}
{:else}
  <div
    {...partProps(root.controller.getHeaderProps(), rest)}
    class={["wui-sidebar__header", className]}
  >
    {@render children?.()}
  </div>
{/if}
