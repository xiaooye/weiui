<!-- Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 58a128923967ee18 -->
<script lang="ts">
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { DrawerContext } from "./context.ts";
import { type DrawerTriggerProps } from "./types.ts";

let { children, child, class: className, ...rest }: DrawerTriggerProps = $props();
const root = DrawerContext.get("DrawerTrigger");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getTriggerProps(), rest), ...attachment((element) => {
  root.triggerElement = element as HTMLElement;
  return () => {
  root.triggerElement = null;
  };
  }), class: [className] } })}
{:else}
  <button
    {...partProps(root.controller.getTriggerProps(), { type: "button", ...rest })}
    bind:this={root.triggerElement}
    class={[className]}
    {@attach diagnosed({"name":"DrawerTrigger","visible":"DrawerTrigger"}, child !== undefined)}
  >
    {@render children?.()}
  </button>
{/if}
