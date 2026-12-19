<!-- Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 2c7498eebea4cb0c -->
<!--
@component
A group of items, labelled by the SidebarGroupLabel inside it.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { SidebarContext, SidebarGroupContext } from "./context.ts";
import { type SidebarGroupProps } from "./types.ts";

let { children, child, class: className, ...rest }: SidebarGroupProps = $props();
const partId = $props.id();
const root = SidebarContext.get("SidebarGroup");
let localKey = $state(partId);
SidebarGroupContext.set({
  get key() {
    return localKey;
  },
});
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getGroupProps(localKey), rest), class: ["wui-sidebar__group", className] } })}
{:else}
  <div
    {...partProps(root.controller.getGroupProps(localKey), rest)}
    class={["wui-sidebar__group", className]}
  >
    {@render children?.()}
  </div>
{/if}
