<!-- Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated b1fe26a7b87b2577 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { SidebarContext } from "./context.ts";
import { type SidebarFooterProps } from "./types.ts";

let { children, child, class: className, ...rest }: SidebarFooterProps = $props();
const root = SidebarContext.get("SidebarFooter");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getFooterProps(), rest), class: ["wui-sidebar__footer", className] } })}
{:else}
  <div
    {...partProps(root.controller.getFooterProps(), rest)}
    class={["wui-sidebar__footer", className]}
  >
    {@render children?.()}
  </div>
{/if}
