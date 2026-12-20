<!-- Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated b391b0aa8b46a47f -->
<!--
@component
An item: a button named by its label, which stays its name while collapsed.
-->
<script lang="ts">
import { textContentOf } from "@weiui/core";
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { afterRender } from "../../binding/page.svelte.ts";
import { SidebarContext } from "./context.ts";
import { type SidebarItemProps } from "./types.ts";

let {
  active = false,
  tooltip,
  icon,
  children,
  child,
  class: className,
  ...rest
}: SidebarItemProps = $props();
const root = SidebarContext.get("SidebarItem");
let labelElement: HTMLElement | null = $state(null);
let localLabel = $state("");
afterRender(
  () => undefined,
  () => {
    localLabel = textContentOf(labelElement);
  },
);
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getItemProps({ active: active, label: tooltip ?? localLabel }), rest), class: ["wui-sidebar__item", className] } })}
{:else}
  <button
    {...partProps(root.controller.getItemProps({ active: active, label: tooltip ?? localLabel }), { type: "button", ...rest })}
    class={["wui-sidebar__item", className]}
    {@attach diagnosed({"name":"SidebarItem","visible":"SidebarItem"}, child !== undefined)}
  >
    {#if icon !== undefined}
      <span aria-hidden="true" class="wui-sidebar__icon">
        {@render icon?.()}
      </span>
    {/if}<span bind:this={labelElement} class="wui-sidebar__label">
      {@render children?.()}
    </span>
  </button>
{/if}
