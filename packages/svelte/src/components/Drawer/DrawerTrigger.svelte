<!-- Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 2cc0f7f68ac41390 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { DrawerContext } from "./context.ts";
import { type DrawerTriggerProps } from "./types.ts";

let { children, child, class: className, ...rest }: DrawerTriggerProps = $props();
const root = DrawerContext.get("DrawerTrigger");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getTriggerProps(), rest), class: [className] } })}
{:else}
  <button
    {...partProps(root.controller.getTriggerProps(), { type: "button", ...rest })}
    class={[className]}
    {@attach diagnosed({"name":"DrawerTrigger","visible":"DrawerTrigger"}, child !== undefined)}
  >
    {@render children?.()}
  </button>
{/if}
