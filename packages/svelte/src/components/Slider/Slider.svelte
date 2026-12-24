<!-- Generated from packages/core/src/blueprint/components/slider.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 5fc1ca9681ff008a -->
<script lang="ts">
import {
  announceFormValue,
  createSliderController,
  fieldValidityProps,
  formFieldInvalid,
  formValueText,
  measureElement,
  readDirection,
  type SliderValue,
} from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useFormReset, useSync } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { SliderContext } from "./context.ts";
import { type SliderProps } from "./types.ts";

let {
  id,
  min = 0,
  max = 100,
  step = 1,
  value = $bindable(),
  defaultValue,
  disabled = false,
  orientation = "horizontal",
  formatValueText,
  label,
  showTooltip = false,
  name,
  form,
  onValueChange,
  onValueCommit,
  children,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: SliderProps = $props();
const env = useConfig();
const generatedId = $props.id();
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
let formAnchorElement: HTMLElement | null = $state(null);
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(() =>
  createSliderController<SliderValue>({
    id: id ?? generatedId,
    min: () => min,
    max: () => max,
    step: () => step,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = Array.isArray(next) ? [...next] : next;
      valueModel.set(value);
      onValueChange?.(value);
    },
    onValueCommit:
      onValueCommit !== undefined ? (value: SliderValue) => onValueCommit?.(value) : undefined,
    disabled: () => disabled,
    orientation: () => orientation,
    label: () => label ?? ariaLabelAttribute,
    labelledBy: () => ariaLabelledbyAttribute ?? undefined,
    describedBy: () => ariaDescribedbyAttribute ?? undefined,
    get formatValueText() {
      return formatValueText;
    },
    measure: measureElement,
    direction: readDirection,
    locale: () => env().locale,
    strings: () => env().strings?.slider,
  }),
);
SliderContext.set(binding);
useFormReset(
  () => formAnchorElement,
  () => binding.controller.syncValue(defaultValue ?? min ?? 0),
);
useSync(
  () => binding.controller.getValues(),
  () => announceFormValue(formAnchorElement),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  class={[
    "wui-slider",
    (orientation === "vertical") && "wui-slider--vertical",
    className,
  ]}
  {@attach diagnosed({"label":"Slider","visible":"Slider"})}
>
  <div {...partProps(binding.controller.getTrackProps())} class="wui-slider__track">
    <div {...partProps(binding.controller.getRangeProps())} class="wui-slider__fill"></div>{@render children?.()}{#if binding.controller.getValues()?.[0] !== undefined}
      <div
        {...partProps(fieldValidityProps(binding.controller.getThumbProps(0), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)))}
        class="wui-slider__thumb"
      >
        {#if showTooltip && binding.controller.isThumbActive(0)}
          <span {...partProps(binding.controller.getTooltipProps())} class="wui-slider__tooltip">
            {binding.controller.formatValue(binding.controller.getValues()?.[0] ?? 0)}
          </span>
        {/if}
      </div>
    {/if}{#if binding.controller.getValues()?.[1] !== undefined}
      <div
        {...partProps(fieldValidityProps(binding.controller.getThumbProps(1), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)))}
        class="wui-slider__thumb"
      >
        {#if showTooltip && binding.controller.isThumbActive(1)}
          <span {...partProps(binding.controller.getTooltipProps())} class="wui-slider__tooltip">
            {binding.controller.formatValue(binding.controller.getValues()?.[1] ?? 0)}
          </span>
        {/if}
      </div>
    {/if}
  </div>{#if name !== undefined}
    <input
      {...partProps(binding.controller.getHiddenInputProps(name), { form: form, disabled: disabled })}
    />
  {/if}<input
    data-wui-component="slider"
    data-part="hiddenInput"
    data-wui-name={name}
    data-wui-control={binding.controller.getRootProps()?.attributes?.id}
    type="hidden"
    form={form}
    tabindex="-1"
    aria-hidden="true"
    autocomplete="off"
    disabled={disabled}
    value={formValueText(binding.controller.getValues())}
    bind:this={formAnchorElement}
  />
</div>
