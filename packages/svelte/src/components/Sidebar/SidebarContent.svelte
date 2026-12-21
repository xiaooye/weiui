<!-- Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 18b43beb2dc0c88a -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { SidebarContext } from "./context.ts";
import { type SidebarContentProps } from "./types.ts";

let { children, child, class: className, ...rest }: SidebarContentProps = $props();
const root = SidebarContext.get("SidebarContent");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getContentProps(), rest), class: ["wui-sidebar__content", className] } })}
{:else}
  <div
    {...partProps(root.controller.getContentProps(), rest)}
    class={["wui-sidebar__content", className]}
  >
    {@render children?.()}
  </div>
{/if}
