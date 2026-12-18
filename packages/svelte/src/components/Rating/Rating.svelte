<!-- Generated from packages/core/src/blueprint/components/rating.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 1bc6768b038bc67f -->
<script lang="ts">
import {
  announceFormValue,
  createRatingController,
  fieldValidityProps,
  formFieldInvalid,
  measureElement,
  readDirection,
} from "@weiui/core";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { useFormReset, useSync } from "../../binding/page.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { RatingContext } from "./context.ts";
import { type RatingProps } from "./types.ts";

let {
  id,
  max = 5,
  value = $bindable(),
  defaultValue = 0,
  disabled = false,
  readOnly = false,
  allowHalf = false,
  allowClear = false,
  label,
  name,
  required = false,
  form,
  onValueChange,
  icon,
  class: className,
  ...rest
}: RatingProps = $props();
const env = useWeiUI();
const generatedId = $props.id();
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
let formAnchorElement: HTMLElement | null = $state(null);
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(() =>
  createRatingController({
    id: id ?? generatedId,
    max: () => max,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = next;
      valueModel.set(value);
      onValueChange?.(value);
    },
    disabled: () => disabled,
    readOnly: () => readOnly,
    allowHalf: () => allowHalf,
    allowClear: () => allowClear,
    label: () => label,
    measure: measureElement,
    direction: readDirection,
    locale: () => env.locale(),
    strings: () => env.strings("rating"),
  }),
);
RatingContext.set(binding);
useFormReset(
  () => formAnchorElement,
  () => binding.controller.syncValue(defaultValue ?? 0),
);
useSync(
  () => binding.controller.getValue(),
  () => announceFormValue(formAnchorElement),
);
</script>

<div
  {...partProps(fieldValidityProps(binding.controller.getRootProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)), rest)}
  class={["wui-rating", className]}
>
  {#each binding.controller.getItems() as star (star)}
    <button {...partProps(binding.controller.getItemProps(star))} class="wui-rating__star">
      {#if icon}
        {@render icon({ star: star, filled: binding.controller.getItemState(star)?.filled, half: binding.controller.getItemState(star)?.half, hovered: binding.controller.getItemState(star)?.hovered })}
      {:else}
        {(binding.controller.getItemState(star)?.filled || binding.controller.getItemState(star)?.half || binding.controller.getItemState(star)?.hovered) ? "★" : "☆"}
      {/if}
    </button>
  {/each}{#if name !== undefined}
    <input
      data-wui-component="rating"
      data-part="hiddenInput"
      type="hidden"
      name={name}
      form={form}
      value={binding.controller.getValue() === undefined ? undefined : `${binding.controller.getValue()}`}
      disabled={disabled}
    />
  {/if}<input
    data-wui-component="rating"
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
    value={(binding.controller.getValue() === 0) ? "" : binding.controller.getValue() === undefined ? undefined : `${binding.controller.getValue()}`}
    bind:this={formAnchorElement}
    class={[required && "wui-sr-only"]}
  />
</div>
