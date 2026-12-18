<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 650f487374761fa0 -->
<!--
@component
A heading over a group of items: not an item, the keys pass over it. Inside a MenuGroup, it names the group.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { MenuContext, MenuGroupContext } from "./context.ts";
import { type MenuLabelProps } from "./types.ts";

let { children, child, class: className, ...rest }: MenuLabelProps = $props();
const root = MenuContext.get("MenuLabel");
const menuGroup = MenuGroupContext.optional();
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getLabelProps(menuGroup?.key), rest), class: [className] } })}
{:else}
  <div {...partProps(root.controller.getLabelProps(menuGroup?.key), rest)} class={[className]}>
    {@render children?.()}
  </div>
{/if}
