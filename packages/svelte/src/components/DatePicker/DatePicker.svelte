<!-- Generated from packages/core/src/blueprint/components/date-picker.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated bc8af78ebf043cb4 -->
<script lang="ts">
import {
  announceFormValue,
  createDatePickerController,
  fieldValidityProps,
  formFieldInvalid,
  formValueText,
} from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import {
  bindController,
  ownerModel,
  partProps,
  share,
  withListener,
} from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useFocusApply, useFormReset, useSync } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { DatePickerContext } from "./context.ts";
import DatePickerContent from "./DatePickerContent.svelte";
import { type DatePickerProps } from "./types.ts";

let {
  id,
  mode = "single",
  granularity = "day",
  value = $bindable(),
  defaultValue,
  range,
  onRangeChange,
  openEnded = false,
  disabled = false,
  readOnly = false,
  placeholder,
  clearable = false,
  min,
  max,
  isDateDisabled,
  variant = "trigger",
  label,
  presets,
  firstDayOfWeek = 0,
  monthChoice = false,
  name,
  form,
  locale,
  onInteractOutside,
  onValueChange,
  topSlot,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: DatePickerProps = $props();
const env = useConfig();
const generatedId = $props.id();
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
let controlElement: HTMLElement | null = $state(null);
let inputWrapperElement: HTMLElement | null = $state(null);
let triggerElement: HTMLElement | null = $state(null);
let elementElement: HTMLElement | null = $state(null);
let formAnchorElement: HTMLElement | null = $state(null);
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(() =>
  createDatePickerController({
    id: id ?? generatedId,
    mode: () => mode,
    granularity: () => granularity,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = next;
      valueModel.set(value);
      onValueChange?.(value);
    },
    range: () => range,
    get onRangeChange() {
      return onRangeChange;
    },
    openEnded: () => openEnded,
    disabled: () => disabled,
    readOnly: () => readOnly,
    label: () => label ?? ariaLabelAttribute,
    labelledBy: () => ariaLabelledbyAttribute ?? undefined,
    describedBy: () => ariaDescribedbyAttribute ?? undefined,
    placeholder: () => placeholder,
    clearable: () => clearable,
    min: () => min,
    max: () => max,
    get isDateDisabled() {
      return isDateDisabled;
    },
    locale: () => locale ?? env().locale,
    strings: () => env().strings?.datePicker,
  }),
);
DatePickerContext.set(
  share(binding, {
    get controlElement() {
      return controlElement;
    },
    set controlElement(element: HTMLElement | null) {
      controlElement = element;
    },
    get inputWrapperElement() {
      return inputWrapperElement;
    },
    set inputWrapperElement(element: HTMLElement | null) {
      inputWrapperElement = element;
    },
    get triggerElement() {
      return triggerElement;
    },
    set triggerElement(element: HTMLElement | null) {
      triggerElement = element;
    },
    get mode() {
      return mode;
    },
    get granularity() {
      return granularity;
    },
    get openEnded() {
      return openEnded;
    },
    get min() {
      return min;
    },
    get max() {
      return max;
    },
    get isDateDisabled() {
      return isDateDisabled;
    },
    get variant() {
      return variant;
    },
    get presets() {
      return presets;
    },
    get firstDayOfWeek() {
      return firstDayOfWeek;
    },
    get monthChoice() {
      return monthChoice;
    },
    get locale() {
      return locale;
    },
    get onInteractOutside() {
      return onInteractOutside;
    },
  }),
);
useFormReset(
  () => formAnchorElement,
  () => binding.controller.reset(),
);
useFocusApply(
  () => !(binding.state.focusPending === null),
  () => elementElement,
  { call: (element) => binding.controller.applyFocus(element) },
);
useSync(
  () => formValueText(binding.controller.getHiddenInputProps(name)?.attributes?.value),
  () => announceFormValue(formAnchorElement),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={elementElement}
  class={["wui-date-picker", className]}
  {@attach diagnosed({"label":"DatePicker","visible":"DatePicker"})}
>
  <div bind:this={controlElement}>
    {#if variant === "input"}
      <div bind:this={inputWrapperElement} class="wui-date-picker__input-wrapper">
        <input
          {...partProps(fieldValidityProps(binding.controller.getInputProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)), withListener({ placeholder: binding.controller.getPlaceholder() }, "oninput", (event: Event) => {
          if (event.defaultPrevented) return;
          binding.controller.input((event.currentTarget as HTMLInputElement).value);
          }))}
          class="wui-date-picker__input"
        />{#if binding.controller.canClear()}
          <button
            {...partProps(binding.controller.getClearProps())}
            class="wui-date-picker__clear"
          >
            ×
          </button>
        {/if}
      </div>
    {:else}
      <div class="wui-date-picker__trigger-row">
        <button
          {...partProps(fieldValidityProps(binding.controller.getTriggerProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)))}
          bind:this={triggerElement}
          class="wui-date-picker__trigger"
        >
          {#if !(binding.controller.getText() === "")}
            {binding.controller.getText()}
          {:else}
            <span class="wui-date-picker__placeholder">
              {binding.controller.getPlaceholder()}
            </span>
          {/if}
        </button>{#if binding.controller.canClear()}
          <button
            {...partProps(binding.controller.getClearProps())}
            class="wui-date-picker__clear"
          >
            ×
          </button>
        {/if}
      </div>
    {/if}{#if name !== undefined}
      <input {...partProps(binding.controller.getHiddenInputProps(name), { form: form })} />
    {/if}<input
      data-wui-component="date-picker"
      data-part="hiddenInput"
      data-wui-name={name}
      data-wui-control={(variant === "input") ? binding.controller.getInputProps()?.attributes?.id : binding.controller.getTriggerProps()?.attributes?.id}
      type="hidden"
      form={form}
      tabindex="-1"
      aria-hidden="true"
      autocomplete="off"
      disabled={false}
      value={formValueText(binding.controller.getHiddenInputProps(name)?.attributes?.value)}
      bind:this={formAnchorElement}
    />{#if binding.controller.isOpen()}
      <DatePickerContent>
        {@render topSlot?.()}
      </DatePickerContent>
    {/if}
  </div>
</div>
