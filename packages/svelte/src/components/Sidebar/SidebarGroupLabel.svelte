<!-- Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 6c0aa1b572beca25 -->
<!--
@component
A heading over a group of items. Inside a SidebarGroup, it names the group.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { SidebarContext, SidebarGroupContext } from "./context.ts";
import { type SidebarGroupLabelProps } from "./types.ts";

let { children, child, class: className, ...rest }: SidebarGroupLabelProps = $props();
const root = SidebarContext.get("SidebarGroupLabel");
const sidebarGroup = SidebarGroupContext.optional();
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getGroupLabelProps(sidebarGroup?.key), rest), class: ["wui-sidebar__group-label", className] } })}
{:else}
  <div
    {...partProps(root.controller.getGroupLabelProps(sidebarGroup?.key), rest)}
    class={["wui-sidebar__group-label", className]}
  >
    {@render children?.()}
  </div>
{/if}
