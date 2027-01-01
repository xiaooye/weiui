<!-- Generated from packages/core/src/blueprint/components/tabs.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 3846755c50624bd9 -->
<script lang="ts">
import { createTabsController } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps, share } from "../../binding/core.svelte.ts";
import { TabsContext } from "./context.ts";
import { type TabsProps } from "./types.ts";

let {
  id,
  value = $bindable(),
  defaultValue,
  orientation = "horizontal",
  loop = true,
  activationMode = "automatic",
  detached = false,
  variant: explicitVariant,
  onValueChange,
  children,
  child,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: TabsProps = $props();
const env = useConfig();
const variant = $derived(
  explicitVariant === undefined ? (env().defaults?.Tabs?.variant ?? "segmented") : explicitVariant,
);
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
    detached: () => detached,
  }),
);
TabsContext.set(
  share(binding, {
    get variant() {
      return variant;
    },
    get ariaDescribedbyAttribute() {
      return ariaDescribedbyAttribute;
    },
    get ariaLabelAttribute() {
      return ariaLabelAttribute;
    },
    get ariaLabelledbyAttribute() {
      return ariaLabelledbyAttribute;
    },
  }),
);
/** The classes of its variants, by prop and value. */
const variants = { variant: { segmented: "", plain: "wui-tabs--plain" } } as const;
</script>

{#if child}
  {@render child({ props: { ...partProps(binding.controller.getRootProps(), rest), class: ["wui-tabs", variants.variant[variant], className] } })}
{:else}
  <div
    {...partProps(binding.controller.getRootProps(), rest)}
    class={["wui-tabs", variants.variant[variant], className]}
  >
    {@render children?.({ value: (valueModel.current ?? binding.state.value) })}
  </div>
{/if}
