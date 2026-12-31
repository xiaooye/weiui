<!-- Generated from packages/core/src/blueprint/components/tabs.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated b89655279ce00198 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed, uniqueValue } from "../../binding/diagnostics.svelte.ts";
import { TabsContext } from "./context.ts";
import { type TabsTriggerProps } from "./types.ts";

let {
  padding,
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
  {@render child({ props: { ...partProps(root.controller.getTriggerProps(value, disabled), rest), class: [
    "wui-tabs__trigger",
    (root.variant === "plain") && "wui-tabs__trigger--plain",
    (padding === "none") && "wui-p-0",
    className,
  ] } })}
{:else}
  <button
    {...partProps(root.controller.getTriggerProps(value, disabled), rest)}
    class={[
      "wui-tabs__trigger",
      (root.variant === "plain") && "wui-tabs__trigger--plain",
      (padding === "none") && "wui-p-0",
      className,
    ]}
    {@attach diagnosed({"name":"TabsTrigger","visible":"TabsTrigger"}, child !== undefined)}
  >
    {@render children?.()}
  </button>
{/if}
