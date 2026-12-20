<!-- Generated from packages/core/src/blueprint/components/tabs.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f04ef37b6e5a2ef0 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed, uniqueValue } from "../../binding/diagnostics.svelte.ts";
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
uniqueValue(root, "Tabs", "TabsTrigger", () => value);
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getTriggerProps(value, disabled), rest), class: ["wui-tabs__trigger", className] } })}
{:else}
  <button
    {...partProps(root.controller.getTriggerProps(value, disabled), rest)}
    class={["wui-tabs__trigger", className]}
    {@attach diagnosed({"name":"TabsTrigger","visible":"TabsTrigger"}, child !== undefined)}
  >
    {@render children?.()}
  </button>
{/if}
