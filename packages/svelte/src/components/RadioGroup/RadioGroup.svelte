<!-- Generated from packages/core/src/blueprint/components/radio-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 5542979be3dc02c7 -->
<script lang="ts">
import {
  announceFormValue,
  createRadioGroupController,
  fieldValidityProps,
  formFieldInvalid,
  readDirection,
} from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps, share } from "../../binding/core.svelte.ts";
import { useFormReset, useSync } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { RadioGroupContext } from "./context.ts";
import { type RadioGroupProps } from "./types.ts";

let {
  id,
  name,
  value = $bindable(),
  defaultValue,
  orientation = "horizontal",
  disabled = false,
  required = false,
  invalid = false,
  size: explicitSize,
  onValueChange,
  children,
  class: className,
  ...rest
}: RadioGroupProps = $props();
const env = useConfig();
const size = $derived(
  explicitSize === undefined ? (env().defaults?.RadioGroup?.size ?? "md") : explicitSize,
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
const binding = bindController(() =>
  createRadioGroupController({
    id: () => id ?? generatedId,
    name: () => name,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = next;
      valueModel.set(value);
      onValueChange?.(value);
    },
    orientation: () => orientation,
    disabled: () => disabled,
    required: () => required,
    invalid: () => invalid,
    direction: readDirection,
  }),
);
RadioGroupContext.set(
  share(binding, {
    get defaultValue() {
      return defaultValue;
    },
  }),
);
useFormReset(
  () => elementElement,
  () => binding.controller.syncValue(defaultValue ?? ""),
);
useSync(
  () => valueModel.current ?? binding.state.value ?? "",
  () => announceFormValue(formAnchorElement),
);
/** The classes of its variants, by prop and value. */
const variants = {
  size: { sm: "wui-radio-group--sm", md: "", lg: "wui-radio-group--lg" },
} as const;
</script>

<div
  {...partProps(fieldValidityProps(binding.controller.getRootProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)), rest)}
  bind:this={elementElement}
  class={[
    "wui-radio-group",
    (orientation === "vertical") && "wui-radio-group--vertical",
    variants.size[size],
    className,
  ]}
>
  {@render children?.({ value: (valueModel.current ?? binding.state.value) })}<input
    data-wui-component="radio-group"
    data-part="hiddenInput"
    data-wui-name={name}
    data-wui-control={binding.controller.getRootProps()?.attributes?.id}
    type="hidden"
    tabindex="-1"
    aria-hidden="true"
    autocomplete="off"
    disabled={disabled}
    value={(valueModel.current ?? binding.state.value) ?? ""}
    bind:this={formAnchorElement}
  />
</div>
