<!-- Generated from packages/core/src/blueprint/components/toggle-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated d859c7ad5ca98a78 -->
<script lang="ts">
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { diagnosed, uniqueValue } from "../../binding/diagnostics.svelte.ts";
import { ToggleGroupContext, ToggleGroupItems } from "./context.ts";
import { type ToggleGroupItemProps } from "./types.ts";

let {
  value,
  disabled = false,
  children,
  child,
  class: className,
  ...rest
}: ToggleGroupItemProps = $props();
const root = ToggleGroupContext.get("ToggleGroupItem");
uniqueValue(root, "ToggleGroup", "ToggleGroupItem", () => value);
const item = ToggleGroupItems.get("ToggleGroupItem").register(() => ({ value }));
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getItemProps(value, disabled), rest), class: ["wui-toggle-group__item", className], ...attachment(item.attach) } })}
{:else}
  <button
    {...partProps(root.controller.getItemProps(value, disabled), rest)}
    class={["wui-toggle-group__item", className]}
    {@attach item.attach}
    {@attach diagnosed({"name":"ToggleGroupItem","visible":"ToggleGroupItem"}, child !== undefined)}
  >
    {@render children?.()}
  </button>
{/if}
