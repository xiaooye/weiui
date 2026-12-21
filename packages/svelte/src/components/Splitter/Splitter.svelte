<!-- Generated from packages/core/src/blueprint/components/splitter.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated eb26cc7517e0bbfb -->
<script lang="ts">
import { createSplitterController, measureElement, readDirection } from "@weiui/core";
import { Collection } from "../../binding/collection.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { SplitterContext, SplitterItems, type SplitterPanelFields } from "./context.ts";
import { type SplitterProps } from "./types.ts";

let {
  id,
  orientation = "horizontal",
  sizes = $bindable(),
  defaultSizes,
  onSizesChange,
  children,
  child,
  class: className,
  ...rest
}: SplitterProps = $props();
const generatedId = $props.id();
const sizesModel = ownerModel(
  () => sizes,
  (next) => (sizes = next),
);
const items = new Collection<SplitterPanelFields>("props", () => {});
SplitterItems.set(items);
const binding = bindController(() =>
  createSplitterController({
    id: id ?? generatedId,
    panels: () => items.fields,
    orientation: () => orientation,
    sizes: () => sizesModel.current,
    defaultSizes: () => defaultSizes,
    onSizesChange: (next) => {
      const value = [...next];
      sizesModel.set(value);
      onSizesChange?.(value);
    },
    measure: measureElement,
    direction: readDirection,
  }),
);
SplitterContext.set(binding);
</script>

{#if child}
  {@render child({ props: { ...partProps(binding.controller.getRootProps(), rest), class: [
    "wui-splitter",
    (orientation === "vertical") && "wui-splitter--vertical",
    className,
  ] } })}
{:else}
  <div
    {...partProps(binding.controller.getRootProps(), rest)}
    class={[
      "wui-splitter",
      (orientation === "vertical") && "wui-splitter--vertical",
      className,
    ]}
  >
    {@render children?.()}
  </div>
{/if}
