<!-- Generated from packages/core/src/blueprint/components/tabs.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 7b0e7924acdba415 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { TabsContext } from "./context.ts";
import { type TabsTriggerProps } from "./types.ts";

let {
  value,
  disabled = false,
  children,
  child,
  class: className,
  ...rest
}: TabsTriggerProps = $props();
const root = TabsContext.get("TabsTrigger");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getTriggerProps(value, disabled), rest), class: ["wui-tabs__trigger", className] } })}
{:else}
  <button
    {...partProps(root.controller.getTriggerProps(value, disabled), rest)}
    class={["wui-tabs__trigger", className]}
  >
    {@render children?.()}
  </button>
{/if}
