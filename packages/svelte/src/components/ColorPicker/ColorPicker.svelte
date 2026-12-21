<!-- Generated from packages/core/src/blueprint/components/color-picker.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 8a9618df44aa2b1b -->
<script lang="ts">
import {
  announceFormValue,
  createColorPickerController,
  fieldValidityProps,
  formFieldInvalid,
  measureElement,
} from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { useSync } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { ColorPickerContext } from "./context.ts";
import { type ColorPickerProps } from "./types.ts";

let {
  id,
  value = $bindable(),
  defaultValue = "#000000",
  disabled = false,
  label,
  showAlpha = false,
  defaultAlpha = 1,
  format,
  onFormatChange,
  swatches,
  showFormatToggle = false,
  name,
  form,
  variant: explicitVariant,
  onValueChange,
  class: className,
  ...rest
}: ColorPickerProps = $props();
const env = useConfig();
const variant = $derived(
  explicitVariant === undefined
    ? (env().defaults?.ColorPicker?.variant ?? "popover")
    : explicitVariant,
);
const generatedId = $props.id();
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
let formAnchorElement: HTMLElement | null = $state(null);
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(
  () =>
    createColorPickerController({
      id: id ?? generatedId,
      value: () => valueModel.current,
      defaultValue: defaultValue,
      onValueChange: (next) => {
        const value = next;
        valueModel.set(value);
        onValueChange?.(value);
      },
      disabled: () => disabled,
      label: () => label,
      showAlpha: () => showAlpha,
      defaultAlpha: defaultAlpha,
      format: () => format,
      get onFormatChange() {
        return onFormatChange;
      },
      measure: measureElement,
      swatches: () => swatches,
      locale: () => env().locale,
      strings: () => env().strings?.colorPicker,
    }),
  (controller) => controller.dispose(),
);
ColorPickerContext.set(binding);
useSync(
  () => binding.controller.getOutput(),
  () => announceFormValue(formAnchorElement),
);
/** The classes of its variants, by prop and value. */
const variants = { variant: { popover: "", inline: "wui-color-picker--inline" } } as const;
</script>

<div
  {...partProps(fieldValidityProps(binding.controller.getRootProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)), rest)}
  class={["wui-color-picker", variants.variant[variant], className]}
>
  <div
    {...partProps(binding.controller.getPreviewProps())}
    class={[
      "wui-color-picker__preview",
      showAlpha && "wui-color-picker__preview--checker",
    ]}
  ></div><div {...partProps(binding.controller.getAreaProps())} class="wui-color-picker__sv">
    {#if binding.controller.getHsv()}
      <div
        {...partProps(binding.controller.getAreaThumbProps())}
        class="wui-color-picker__sv-thumb"
      ></div>
    {/if}
  </div><input {...partProps(binding.controller.getHueProps())} class="wui-color-picker__hue" />{#if showAlpha}
    <input {...partProps(binding.controller.getAlphaProps())} class="wui-color-picker__alpha" />
  {/if}{#if showFormatToggle}
    <div
      {...partProps(binding.controller.getFormatGroupProps())}
      class="wui-color-picker__format"
    >
      {#each binding.controller.getFormats() as formatEntry (formatEntry)}
        <button
          {...partProps(binding.controller.getFormatProps(formatEntry))}
          class="wui-color-picker__format-btn"
        >
          {formatEntry?.toUpperCase()}
        </button>
      {/each}
    </div>
  {/if}<input
    {...partProps(fieldValidityProps(binding.controller.getInputProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)))}
    class="wui-color-picker__input"
  /><div {...partProps(binding.controller.getLiveRegionProps())}>
    {binding.state.announcement}
  </div>{#if (swatches !== undefined) && (!(swatches.length === 0))}
    <div
      {...partProps(binding.controller.getSwatchGroupProps())}
      class="wui-color-picker__swatches"
    >
      {#each swatches as color (color)}
        <button
          {...partProps(binding.controller.getSwatchProps(color))}
          class="wui-color-picker__swatch"
        ></button>
      {/each}
    </div>
  {/if}{#if name !== undefined}
    <input
      data-wui-component="color-picker"
      data-part="hiddenInput"
      type="hidden"
      name={name}
      form={form}
      value={binding.controller.getOutput()}
      disabled={disabled}
      aria-hidden="true"
    />
  {/if}<input
    data-wui-component="color-picker"
    data-part="hiddenInput"
    data-wui-name={name}
    data-wui-control={binding.controller.getRootProps()?.attributes?.id}
    type="hidden"
    form={form}
    tabindex="-1"
    aria-hidden="true"
    autocomplete="off"
    disabled={disabled}
    value={binding.controller.getOutput()}
    bind:this={formAnchorElement}
  />
</div>
