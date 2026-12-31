<!-- Generated from packages/core/src/blueprint/components/time-picker.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 98fbba30d722a77b -->
<!--
@component
A time of day, typed into a field or chosen from a list of hours and one of minutes.
-->
<script lang="ts">
import {
  announceFormValue,
  createTimePickerController,
  fieldValidityProps,
  formFieldInvalid,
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
import Glyph from "../../binding/Glyph.svelte";
import { useFocusApply, useFormReset, useSync } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { TimePickerContext } from "./context.ts";
import TimePickerContent from "./TimePickerContent.svelte";
import { type TimePickerProps } from "./types.ts";

let {
  id,
  value = $bindable(),
  defaultValue,
  min,
  max,
  step = 5,
  clearable = false,
  disabled = false,
  readOnly = false,
  placeholder,
  label,
  required = false,
  name,
  form,
  locale,
  onValueChange,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: TimePickerProps = $props();
const env = useConfig();
const generatedId = $props.id();
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
let controlElement: HTMLElement | null = $state(null);
let elementElement: HTMLElement | null = $state(null);
let formAnchorElement: HTMLElement | null = $state(null);
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(() =>
  createTimePickerController({
    id: id ?? generatedId,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = next;
      valueModel.set(value);
      onValueChange?.(value);
    },
    min: () => min,
    max: () => max,
    step: () => step,
    clearable: () => clearable,
    disabled: () => disabled,
    readOnly: () => readOnly,
    label: () => label ?? ariaLabelAttribute,
    labelledBy: () => ariaLabelledbyAttribute ?? undefined,
    describedBy: () => ariaDescribedbyAttribute ?? undefined,
    placeholder: () => placeholder,
    locale: () => locale ?? env().locale,
    strings: () => env().strings?.timePicker,
  }),
);
TimePickerContext.set(
  share(binding, {
    get controlElement() {
      return controlElement;
    },
    set controlElement(element: HTMLElement | null) {
      controlElement = element;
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
  () => binding.controller.getValue() ?? "",
  () => announceFormValue(formAnchorElement),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={elementElement}
  class={["wui-time-picker", className]}
  {@attach diagnosed({"label":"TimePicker","visible":"TimePicker"})}
>
  <div bind:this={controlElement} class="wui-time-picker__control">
    <input
      {...partProps(fieldValidityProps(binding.controller.getInputProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)), withListener({ placeholder: binding.controller.getPlaceholder() }, "oninput", (event: Event) => {
      if (event.defaultPrevented) return;
      binding.controller.input((event.currentTarget as HTMLInputElement).value);
      }))}
      class="wui-time-picker__input"
    />{#if binding.controller.canClear()}
      <button {...partProps(binding.controller.getClearProps())} class="wui-time-picker__button">
        <Glyph name="close" />
      </button>
    {/if}<button {...partProps(binding.controller.getTriggerProps())} class="wui-time-picker__button">
      <Glyph name="chevron-down" />
    </button>{#if name !== undefined}
      <input {...partProps(binding.controller.getHiddenInputProps(name), { form: form })} />
    {/if}<input
      data-wui-component="time-picker"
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
      value={binding.controller.getValue() ?? ""}
      bind:this={formAnchorElement}
      class={[required && "wui-sr-only"]}
    />{#if binding.controller.isOpen()}
      <TimePickerContent />
    {/if}
  </div>
</div>
