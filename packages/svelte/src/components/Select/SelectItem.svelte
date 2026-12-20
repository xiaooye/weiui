<!-- Generated from packages/core/src/blueprint/components/select.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 17e07b59f3848a9d -->
<script lang="ts">
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { diagnosed, uniqueValue } from "../../binding/diagnostics.svelte.ts";
import { SelectContext, SelectItems } from "./context.ts";
import { type SelectItemProps } from "./types.ts";

let {
  value,
  disabled = false,
  children,
  child,
  class: className,
  ...rest
}: SelectItemProps = $props();
const root = SelectContext.get("SelectItem");
uniqueValue(root, "Select", "SelectItem", () => value);
const item = SelectItems.get("SelectItem").register(() => ({ value, disabled }));
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getItemProps(root.controller.indexOf(value)), rest), class: ["wui-select__item", className], ...attachment(item.attach) } })}
{:else}
  <div
    {...partProps(root.controller.getItemProps(root.controller.indexOf(value)), rest)}
    class={["wui-select__item", className]}
    {@attach item.attach}
    {@attach diagnosed({"name":"SelectItem","visible":"SelectItem"}, child !== undefined)}
  >
    {@render children?.()}
  </div>
{/if}
