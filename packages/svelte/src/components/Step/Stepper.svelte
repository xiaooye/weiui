<!-- Generated from packages/core/src/blueprint/components/stepper.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 3847acc49256abbc -->
<script lang="ts">
import { createStepperController } from "@weiui/core";
import { Collection } from "../../binding/collection.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { StepContext, StepperItems } from "./context.ts";
import { type StepperProps } from "./types.ts";

let {
  id,
  activeStep = $bindable(),
  defaultActiveStep = 0,
  orientation = "horizontal",
  onActiveStepChange,
  children,
  child,
  class: className,
  ...rest
}: StepperProps = $props();
const generatedId = $props.id();
const activeStepModel = ownerModel(
  () => activeStep,
  (next) => (activeStep = next),
);
const items = new Collection("index", () => {});
StepperItems.set(items);
const binding = bindController(() =>
  createStepperController({
    id: id ?? generatedId,
    activeStep: () => activeStepModel.current,
    defaultActiveStep: defaultActiveStep,
    onActiveStepChange: (next) => {
      const value = next;
      activeStepModel.set(value);
      onActiveStepChange?.(value);
    },
    orientation: () => orientation,
    clickable: () => onActiveStepChange !== undefined,
  }),
);
StepContext.set(binding);
</script>

{#if child}
  {@render child({ props: { ...partProps(binding.controller.getRootProps(), rest), class: [
    "wui-stepper",
    (orientation === "vertical") && "wui-stepper--vertical",
    className,
  ] } })}
{:else}
  <div
    {...partProps(binding.controller.getRootProps(), rest)}
    class={[
      "wui-stepper",
      (orientation === "vertical") && "wui-stepper--vertical",
      className,
    ]}
  >
    {@render children?.()}
  </div>
{/if}
