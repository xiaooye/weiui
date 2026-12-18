<!-- Generated from packages/core/src/blueprint/components/tabs.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ffb431f0bb49361a -->
<script lang="ts">
import { createTabsController } from "@weiui/core";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { TabsContext } from "./context.ts";
import { type TabsProps } from "./types.ts";

let {
  id,
  value = $bindable(),
  defaultValue,
  orientation = "horizontal",
  loop = true,
  activationMode = "automatic",
  onValueChange,
  children,
  child,
  class: className,
  ...rest
}: TabsProps = $props();
const generatedId = $props.id();
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(() =>
  createTabsController({
    id: id ?? generatedId,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = next;
      valueModel.set(value);
      onValueChange?.(value);
    },
    orientation: () => orientation,
    loop: () => loop,
    activationMode: () => activationMode,
  }),
);
TabsContext.set(binding);
</script>

{#if child}
  {@render child({ props: { ...partProps(binding.controller.getRootProps(), rest), class: ["wui-tabs", className] } })}
{:else}
  <div {...partProps(binding.controller.getRootProps(), rest)} class={["wui-tabs", className]}>
    {@render children?.({ value: (valueModel.current ?? binding.state.value) })}
  </div>
{/if}
