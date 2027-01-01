<!-- Generated from packages/core/src/blueprint/components/checkbox.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 88bd7d7994e20ba0 -->
<script lang="ts">
import { createChoiceController, flagOf, messageOf, resetChoiceInput } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useDomProperties, useFormReset } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { CheckboxContext } from "./context.ts";
import { type CheckboxProps } from "./types.ts";

let {
  id,
  checked = $bindable(),
  defaultChecked = false,
  defaultIndeterminate = false,
  indeterminate,
  disabled,
  label,
  wrap,
  invalid,
  description,
  error,
  size: explicitSize,
  color: explicitColor,
  onCheckedChange,
  children,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  style,
  ...rest
}: CheckboxProps = $props();
const env = useConfig();
const size = $derived(
  explicitSize === undefined ? (env().defaults?.Checkbox?.size ?? "md") : explicitSize,
);
const color = $derived(
  explicitColor === undefined ? (env().defaults?.Checkbox?.color ?? "primary") : explicitColor,
);
const generatedId = $props.id();
const fieldContext = FieldContext.optional();
let inputElement: HTMLElement | null = $state(null);
const checkedModel = ownerModel(
  () => checked,
  (next) => (checked = next),
);
const binding = bindController(() =>
  createChoiceController({
    id: () => id ?? generatedId,
    component: "checkbox",
    control: "input",
    checked: () => checkedModel.current,
    defaultChecked: defaultChecked,
    onCheckedChange: (next) => {
      const value = next;
      checkedModel.set(value);
      onCheckedChange?.(value);
    },
    defaultIndeterminate: defaultIndeterminate,
    indeterminate: () => indeterminate,
    disabled: () => disabled,
    invalid: () => invalid ?? (fieldContext?.controller !== undefined ? undefined : flagOf(error)),
    field: () => fieldContext?.controller,
  }),
);
CheckboxContext.set(binding);
useDomProperties(
  () => inputElement,
  () => ({
    checked: binding.controller.isChecked(),
    indeterminate: binding.controller.isIndeterminate(),
    defaultChecked: defaultChecked,
  }),
);
useFormReset(
  () => inputElement,
  () =>
    resetChoiceInput(
      binding.controller.reset,
      binding.controller.isChecked,
      binding.controller.isIndeterminate,
      inputElement,
    ),
);
/** The classes of its variants, by prop and value. */
const variants = {
  size: { sm: "wui-checkbox--sm", md: "", lg: "wui-checkbox--lg" },
  color: {
    primary: "",
    success: "wui-checkbox--color-success",
    warning: "wui-checkbox--color-warning",
    destructive: "wui-checkbox--color-destructive",
  },
} as const;
</script>

<div
  {...partProps(binding.controller.getRootProps(), { style })}
  class={["wui-checkbox", variants.size[size], variants.color[color], className]}
>
  <div class="wui-checkbox__row">
    <input
      {...partProps(binding.controller.getInputProps({ description: typeof description === "function" || ((typeof description === "function" ? undefined : description) !== undefined), error: messageOf(error) !== undefined, describedBy: { before: (ariaDescribedbyAttribute ?? undefined) } }), rest)}
      bind:this={inputElement}
      class="wui-checkbox__input"
      {@attach diagnosed({"label":"Checkbox","visible":"Checkbox"})}
    />{#if children !== undefined || (label !== undefined)}
      <label
        {...partProps(binding.controller.getLabelProps())}
        class={[
          "wui-checkbox__label",
          (wrap === "anywhere") && "wui-wrap-anywhere",
          (wrap === "pre-wrap") && "wui-wrap-pre",
        ]}
      >
        {#if children}
          {@render children({ checked: binding.controller.isChecked(), indeterminate: binding.controller.isIndeterminate() })}
        {:else}
          {label}
        {/if}
      </label>
    {/if}
  </div>{#if typeof description === "function" || ((typeof description === "function" ? undefined : description) !== undefined)}
    <p
      {...partProps(binding.controller.getDescriptionProps())}
      class="wui-checkbox__description"
    >
      {#if typeof description === "function"}
        {@render description()}
      {:else}
        {(typeof description === "function" ? undefined : description)}
      {/if}
    </p>
  {/if}{#if messageOf(error) !== undefined}
    <p {...partProps(binding.controller.getErrorProps())} class="wui-checkbox__error">
      {messageOf(error)}
    </p>
  {/if}
</div>
