<!-- Generated from packages/core/src/blueprint/components/input-number.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated cccdddb7af84f275 -->
<script lang="ts">
import {
  announceFormValue,
  createInputNumberController,
  fieldValidityProps,
  formFieldInvalid,
} from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useDomProperties, useFormReset, useSync } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { InputNumberContext } from "./context.ts";
import { type InputNumberProps } from "./types.ts";

let {
  id,
  min,
  max,
  step = 1,
  value = $bindable(),
  defaultValue = 0,
  disabled = false,
  formatOptions,
  formatValueText,
  name,
  required = false,
  form,
  locale,
  onValueChange,
  prefix,
  suffix,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: InputNumberProps = $props();
const env = useConfig();
const generatedId = $props.id();
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
let inputElement: HTMLElement | null = $state(null);
let formAnchorElement: HTMLElement | null = $state(null);
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(() =>
  createInputNumberController({
    id: id ?? generatedId,
    min: () => min,
    max: () => max,
    step: () => step,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = next;
      valueModel.set(value);
      onValueChange?.(value);
    },
    disabled: () => disabled,
    formatOptions: () => formatOptions,
    get formatValueText() {
      return formatValueText;
    },
    label: () => ariaLabelAttribute ?? (fieldContext?.controller ? null : undefined),
    labelledBy: () => ariaLabelledbyAttribute ?? undefined,
    describedBy: () => ariaDescribedbyAttribute ?? undefined,
    inputId: () => fieldContext?.controller?.getIds()?.control,
    locale: () => locale ?? env().locale,
    strings: () => env().strings?.inputNumber,
  }),
);
InputNumberContext.set(binding);
useDomProperties(
  () => inputElement,
  () => ({ defaultValue: binding.controller.format(defaultValue ?? 0) }),
);
useFormReset(
  () => inputElement,
  () => binding.controller.reset(),
);
useSync(
  () =>
    binding.controller.getValue() === undefined ? undefined : `${binding.controller.getValue()}`,
  () => announceFormValue(formAnchorElement),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  class={["wui-input-number", className]}
  {@attach diagnosed({"label":"InputNumber","visible":"InputNumber"})}
>
  <button
    {...partProps(binding.controller.getDecrementTriggerProps())}
    class="wui-input-number__btn"
  >
    −
  </button>{#if prefix !== undefined}
    <span class="wui-input-number__affix">
      {@render prefix?.()}
    </span>
  {/if}<input
    {...partProps(fieldValidityProps(binding.controller.getInputProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)), withListener({}, "oninput", (event: Event) => {
    if (event.defaultPrevented) return;
    binding.controller.input((event.currentTarget as HTMLInputElement).value);
    }))}
    bind:this={inputElement}
    class="wui-input-number__input"
  />{#if suffix !== undefined}
    <span class="wui-input-number__affix">
      {@render suffix?.()}
    </span>
  {/if}<button
    {...partProps(binding.controller.getIncrementTriggerProps())}
    class="wui-input-number__btn"
  >
    +
  </button>{#if name !== undefined}
    <input
      data-wui-component="input-number"
      data-part="hiddenInput"
      type="hidden"
      name={name}
      form={form}
      value={binding.controller.getValue() === undefined ? undefined : `${binding.controller.getValue()}`}
      disabled={disabled}
    />
  {/if}<input
    data-wui-component="input-number"
    data-part="hiddenInput"
    data-wui-name={name}
    data-wui-control={binding.controller.getInputProps()?.attributes?.id}
    data-required={required ? "" : undefined}
    type={required ? "text" : "hidden"}
    form={form}
    tabindex="-1"
    aria-hidden="true"
    autocomplete="off"
    required={required}
    disabled={disabled}
    value={binding.controller.getValue() === undefined ? undefined : `${binding.controller.getValue()}`}
    bind:this={formAnchorElement}
    class={[required && "wui-sr-only"]}
  />
</div>
