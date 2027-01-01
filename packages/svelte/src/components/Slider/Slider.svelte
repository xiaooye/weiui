<!-- Generated from packages/core/src/blueprint/components/slider.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 8a090d9174d21a76 -->
<script lang="ts">
import {
  announceFormValue,
  createSliderController,
  cssLength,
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
  origin,
  value = $bindable(),
  defaultValue,
  disabled = false,
  readOnly = false,
  orientation = "horizontal",
  variant = "track",
  buffered,
  marks,
  rate,
  trackKey,
  formatValueText,
  formatHint,
  mediaTime,
  lineWidth,
  handleSize,
  label,
  showTooltip = false,
  name,
  form,
  handle: explicitHandle,
  onValueChange,
  onValueCommit,
  children,
  hint,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: SliderProps = $props();
const env = useConfig();
const handle = $derived(
  explicitHandle === undefined ? (env().defaults?.Slider?.handle ?? "always") : explicitHandle,
);
const generatedId = $props.id();
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
let elementElement: HTMLElement | null = $state(null);
let formAnchorElement: HTMLElement | null = $state(null);
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(
  () =>
    createSliderController<SliderValue>({
      id: id ?? generatedId,
      min: () => min,
      max: () => max,
      step: () => step,
      origin: () => origin,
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
      readOnly: () => readOnly,
      orientation: () => orientation,
      variant: () => variant,
      buffered: () => buffered,
      marks: () => marks,
      rate: () => rate,
      trackKey: () => trackKey,
      showHint: () => hint !== undefined || showTooltip,
      label: () => label ?? ariaLabelAttribute,
      labelledBy: () => ariaLabelledbyAttribute ?? undefined,
      describedBy: () => ariaDescribedbyAttribute ?? undefined,
      get formatValueText() {
        return formatValueText;
      },
      get formatHint() {
        return formatHint;
      },
      measure: measureElement,
      direction: readDirection,
      locale: () => env().locale,
      strings: () => env().strings?.slider,
    }),
  (controller) => controller.halt(),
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
useSync(
  () => binding.controller.getPace(),
  () => binding.controller.glide(elementElement),
);
/** The classes of its variants, by prop and value. */
const variants = {
  handle: { always: "", hover: "wui-slider--handle-hover", none: "wui-slider--handle-none" },
} as const;
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={elementElement}
  class={[
    "wui-slider",
    (variant === "line") && "wui-slider--line",
    ((variant === "line") && (mediaTime !== undefined)) && "wui-slider--media",
    ((orientation === "vertical") && (!(variant === "line"))) && "wui-slider--vertical",
    variants.handle[handle],
    className,
  ]}
  style:--wui-slider-line={cssLength(lineWidth)}
  style:--wui-slider-dot={cssLength(handleSize)}
  {@attach diagnosed({"label":"Slider","visible":"Slider"})}
>
  <div
    {...partProps(binding.controller.getTrackProps())}
    class={[
      !(variant === "line") && "wui-slider__track",
      (variant === "line") && "wui-slider__lane",
    ]}
  >
    {#if variant === "line"}
      <div {...partProps(binding.controller.getLineProps())} class="wui-slider__line">
        {#if buffered !== undefined}
          <div
            {...partProps(binding.controller.getBufferedProps())}
            class="wui-slider__buffered"
          ></div>
        {/if}<div {...partProps(binding.controller.getRangeProps())} class="wui-slider__played"></div>
      </div>
    {:else}
      <div {...partProps(binding.controller.getRangeProps())} class="wui-slider__fill"></div>
    {/if}{@render children?.()}{#if variant === "line"}
      {#if !readOnly}
        {#if binding.controller.getValues()?.[0] !== undefined}
          <div
            {...partProps(fieldValidityProps(binding.controller.getThumbProps(0), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)))}
            class="wui-slider__grip"
          ></div><div {...partProps(binding.controller.getHandleProps(0))} class="wui-slider__handle"></div>
        {/if}{#if binding.controller.getValues()?.[1] !== undefined}
          <div
            {...partProps(fieldValidityProps(binding.controller.getThumbProps(1), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)))}
            class="wui-slider__grip"
          ></div><div {...partProps(binding.controller.getHandleProps(1))} class="wui-slider__handle"></div>
        {/if}
      {/if}{#if binding.controller.isHintShown()}
        <div {...partProps(binding.controller.getHintProps())} class="wui-slider__hint">
          {#if hint}
            {@render hint({ value: binding.controller.getHintValue(), label: binding.controller.getSegmentLabel(binding.controller.getHintValue()) })}
          {:else}
            <div class="wui-slider__hint-text">
              {#if binding.controller.getSegmentLabel(binding.controller.getHintValue()) !== undefined}
                <span class="wui-slider__hint-name">
                  {binding.controller.getSegmentLabel(binding.controller.getHintValue())}
                </span>
              {/if}{#if showTooltip}
                <span>
                  {binding.controller.formatHint(binding.controller.getHintValue())}
                </span>
              {/if}
            </div>
          {/if}
        </div>
      {/if}
    {:else}
      {#if binding.controller.getValues()?.[0] !== undefined}
        <div
          {...partProps(fieldValidityProps(binding.controller.getThumbProps(0), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)))}
          class="wui-slider__thumb"
        >
          {#if showTooltip && binding.controller.isThumbActive(0)}
            <span
              {...partProps(binding.controller.getTooltipProps())}
              class="wui-slider__tooltip"
            >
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
            <span
              {...partProps(binding.controller.getTooltipProps())}
              class="wui-slider__tooltip"
            >
              {binding.controller.formatValue(binding.controller.getValues()?.[1] ?? 0)}
            </span>
          {/if}
        </div>
      {/if}
    {/if}
  </div>{#if (variant === "line") && (mediaTime !== undefined)}
    <span aria-hidden="true" dir="ltr" class="wui-slider__clock">
      {mediaTime(binding.controller.getValues()?.[0] ?? 0)}<span class="wui-slider__duration">
        {" / "}{mediaTime(max ?? 100)}
      </span>
    </span>
  {/if}{#if name !== undefined}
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
