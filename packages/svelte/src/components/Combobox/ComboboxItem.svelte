<!-- Generated from packages/core/src/blueprint/components/combobox.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 84c8400db2ce0cf3 -->
<script lang="ts">
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { diagnosed, uniqueValue } from "../../binding/diagnostics.svelte.ts";
import { ComboboxContext, ComboboxItems } from "./context.ts";
import { type ComboboxItemProps } from "./types.ts";

let {
  value,
  disabled = false,
  children,
  child,
  class: className,
  ...rest
}: ComboboxItemProps = $props();
const root = ComboboxContext.get("ComboboxItem");
uniqueValue(root, "Combobox", "ComboboxItem", () => value);
const item = ComboboxItems.get("ComboboxItem").register(() => ({ value, disabled }));
</script>

{#if root.controller.indexOf(value) >= 0}
  {#if child}
    {@render child({ props: { ...partProps(root.controller.getItemProps(root.controller.indexOf(value)), rest), class: ["wui-combobox__item", className], ...attachment(item.attach) } })}
  {:else}
    <div
      {...partProps(root.controller.getItemProps(root.controller.indexOf(value)), rest)}
      class={["wui-combobox__item", className]}
      {@attach item.attach}
      {@attach diagnosed({"name":"ComboboxItem","visible":"ComboboxItem"}, child !== undefined)}
    >
      {@render children?.()}
    </div>
  {/if}
{/if}
