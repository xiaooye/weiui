<!-- Generated from packages/core/src/blueprint/components/input-otp.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f9cfe9e33222d8f2 -->
<script lang="ts">
import {
  announceFormValue,
  createInputOTPController,
  fieldValidityProps,
  formFieldInvalid,
} from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { useFormReset, useSync } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { InputOTPContext } from "./context.ts";
import { type InputOTPProps } from "./types.ts";

let {
  id,
  length = 6,
  value = $bindable(),
  defaultValue,
  pattern,
  groups,
  disabled = false,
  onComplete,
  name,
  required = false,
  form,
  onValueChange,
  "aria-label": ariaLabelAttribute,
  class: className,
  ...rest
}: InputOTPProps = $props();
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
  createInputOTPController({
    id: id ?? generatedId,
    length: () => length,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = next;
      valueModel.set(value);
      onValueChange?.(value);
    },
    pattern: () => pattern,
    groups: () => groups,
    disabled: () => disabled,
    get onComplete() {
      return onComplete;
    },
    label: () => ariaLabelAttribute ?? undefined,
    field: () => fieldContext?.controller,
    locale: () => env().locale,
    strings: () => env().strings?.inputOTP,
  }),
);
InputOTPContext.set(binding);
useFormReset(
  () => formAnchorElement,
  () => binding.controller.reset(),
);
useSync(
  () =>
    binding.controller.getValue()?.length < binding.controller.getLength()
      ? ""
      : binding.controller.getValue(),
  () => announceFormValue(formAnchorElement),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  class={["wui-input-otp", className]}
>
  {#each Array.from({ length: binding.controller.getLength() }, (_, at) => at + 1) as position (position)}
    <input
      {...partProps(fieldValidityProps(binding.controller.getSlotProps(position - 1), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)))}
      class="wui-input-otp__slot"
    />{#if binding.controller.hasSeparatorAfter(position - 1)}
      <span
        {...partProps(binding.controller.getSeparatorProps())}
        class="wui-input-otp__separator"
      >
        -
      </span>
    {/if}
  {/each}{#if name !== undefined}
    <input
      data-wui-component="input-otp"
      data-part="hiddenInput"
      type="hidden"
      name={name}
      form={form}
      value={(binding.controller.getValue()?.length < binding.controller.getLength()) ? "" : binding.controller.getValue()}
      disabled={disabled}
    />
  {/if}<input
    data-wui-component="input-otp"
    data-part="hiddenInput"
    data-wui-name={name}
    data-wui-control={binding.controller.getRootProps()?.attributes?.id}
    data-required={required ? "" : undefined}
    type={required ? "text" : "hidden"}
    form={form}
    tabindex="-1"
    aria-hidden="true"
    autocomplete="off"
    required={required}
    disabled={disabled}
    value={(binding.controller.getValue()?.length < binding.controller.getLength()) ? "" : binding.controller.getValue()}
    bind:this={formAnchorElement}
    class={[required && "wui-sr-only"]}
  />
</div>
