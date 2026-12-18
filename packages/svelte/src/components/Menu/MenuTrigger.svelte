<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 8e1b147830a79dc3 -->
<script lang="ts">
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { MenuContext } from "./context.ts";
import { type MenuTriggerProps } from "./types.ts";

let { children, child, class: className, ...rest }: MenuTriggerProps = $props();
const root = MenuContext.get("MenuTrigger");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getTriggerProps(), rest), ...attachment((element) => {
  root.triggerElement = element as HTMLElement;
  return () => {
  root.triggerElement = null;
  };
  }), class: ["wui-menu__trigger", className] } })}
{:else}
  <button
    {...partProps(root.controller.getTriggerProps(), rest)}
    bind:this={root.triggerElement}
    class={["wui-menu__trigger", className]}
  >
    {@render children?.()}
  </button>
{/if}
