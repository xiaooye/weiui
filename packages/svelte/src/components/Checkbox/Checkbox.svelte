<script lang="ts">
import { createCheckboxController } from "@weiui/core";
import { bindController, partProps } from "../../binding.svelte.ts";
import type { CheckboxProps } from "./types.ts";

let {
  checked = $bindable(),
  defaultChecked,
  indeterminate = $bindable(),
  onCheckedChange,
  label,
  description,
  error,
  invalid,
  disabled,
  size = "md",
  color = "primary",
  id,
  class: className,
  children,
  ...rest
}: CheckboxProps = $props();

const uid = $props.id();
const errorText = $derived(typeof error === "string" && error.length > 0 ? error : undefined);
const checkbox = bindController(() =>
  createCheckboxController({
    id: () => id ?? `checkbox-${uid}`,
    control: "input",
    defaultChecked,
    checked: () => checked,
    indeterminate: () => indeterminate,
    disabled: () => disabled ?? false,
    invalid: () => invalid ?? (error === true || errorText !== undefined),
    onCheckedChange: (next) => {
      checked = next;
      // A click out of the mixed state settles it: the owner's `indeterminate` is cleared.
      if (indeterminate) indeterminate = false;
      onCheckedChange?.(next);
    },
  }),
);

let input: HTMLInputElement | undefined = $state();
// The mixed state is a property of the input, not an attribute.
$effect(() => {
  void checkbox.state;
  if (input) input.indeterminate = checkbox.controller.isIndeterminate();
});

const control = $derived(
  checkbox.part(
    (c) => c.getInputProps({ description: description !== undefined, error: !!errorText }),
    rest,
  ),
);
const root = $derived(checkbox.part((c) => c.getRootProps()));
const labelProps = $derived(checkbox.part((c) => c.getLabelProps()));
</script>

<div
  {...root}
  class={[
    "wui-checkbox",
    size !== "md" && `wui-checkbox--${size}`,
    color !== "primary" && `wui-checkbox--color-${color}`,
    className,
  ]}
>
  <div class="wui-checkbox__row">
    <input bind:this={input} {...control} class="wui-checkbox__input" />
    {#if children || label}
      <label {...labelProps} class="wui-checkbox__label">
        {#if children}{@render children()}{:else}{label}{/if}
      </label>
    {/if}
  </div>
  {#if description !== undefined}
    <p {...partProps(checkbox.controller.getDescriptionProps())} class="wui-checkbox__description">
      {description}
    </p>
  {/if}
  {#if errorText}
    <p {...partProps(checkbox.controller.getErrorProps())} class="wui-checkbox__error">
      {errorText}
    </p>
  {/if}
</div>
