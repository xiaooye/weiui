<!-- Generated from packages/core/src/blueprint/components/accordion.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated da9fc7f81e633724 -->
<script lang="ts">
import { createAccordionController } from "@weiui/core";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { AccordionContext } from "./context.ts";
import { type AccordionProps } from "./types.ts";

let {
  id,
  type = "single",
  value = $bindable(),
  defaultValue,
  onValueChange,
  children,
  child,
  class: className,
  ...rest
}: AccordionProps = $props();
const generatedId = $props.id();
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(() =>
  createAccordionController({
    id: id ?? generatedId,
    type: () => type,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = [...next];
      valueModel.set(value);
      onValueChange?.(value);
    },
    closedContent: "inert",
  }),
);
AccordionContext.set(binding);
</script>

{#if child}
  {@render child({ props: { ...partProps(binding.controller.getRootProps(), rest), class: ["wui-accordion", className] } })}
{:else}
  <div
    {...partProps(binding.controller.getRootProps(), rest)}
    class={["wui-accordion", className]}
  >
    {@render children?.({ value: (valueModel.current ?? [...binding.state.expanded]) })}
  </div>
{/if}
