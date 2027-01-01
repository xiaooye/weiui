<!-- Generated from packages/core/src/blueprint/components/switch.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated bc1dd4d16a1ed698 -->
<script lang="ts">
import { createChoiceController, resetChoiceInput } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useDomProperties, useFormReset } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { SwitchContext } from "./context.ts";
import { type SwitchProps } from "./types.ts";

let {
  id,
  checked = $bindable(),
  defaultChecked = false,
  disabled,
  invalid,
  label,
  wrap,
  size: explicitSize,
  onCheckedChange,
  onLabel,
  offLabel,
  children,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  style,
  ...rest
}: SwitchProps = $props();
const env = useConfig();
const size = $derived(
  explicitSize === undefined ? (env().defaults?.Switch?.size ?? "md") : explicitSize,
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
    component: "switch",
    control: "input",
    checked: () => checkedModel.current,
    defaultChecked: defaultChecked,
    onCheckedChange: (next) => {
      const value = next;
      checkedModel.set(value);
      onCheckedChange?.(value);
    },
    disabled: () => disabled,
    invalid: () => invalid,
    field: () => fieldContext?.controller,
  }),
);
SwitchContext.set(binding);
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
const variants = { size: { sm: "wui-switch--sm", md: "", lg: "wui-switch--lg" } } as const;
</script>

<div
  {...partProps(binding.controller.getRootProps(), { style })}
  class={[
    "wui-switch",
    (onLabel !== undefined || offLabel !== undefined) && "wui-switch--with-track-labels",
    variants.size[size],
    className,
  ]}
>
  <span class="wui-switch__control">
    <input
      {...partProps(binding.controller.getInputProps({ describedBy: { before: (ariaDescribedbyAttribute ?? undefined) } }), rest)}
      bind:this={inputElement}
      class="wui-switch__input"
      {@attach diagnosed({"label":"Switch","visible":"Switch"})}
    />{#if onLabel !== undefined}
      <span
        aria-hidden="true"
        class={["wui-switch__track-label", "wui-switch__track-label--on"]}
      >
        {@render onLabel?.()}
      </span>
    {/if}{#if offLabel !== undefined}
      <span
        aria-hidden="true"
        class={["wui-switch__track-label", "wui-switch__track-label--off"]}
      >
        {@render offLabel?.()}
      </span>
    {/if}
  </span>{#if children !== undefined || (label !== undefined)}
    <label
      {...partProps(binding.controller.getLabelProps())}
      class={[
        "wui-switch__label",
        (wrap === "anywhere") && "wui-wrap-anywhere",
        (wrap === "pre-wrap") && "wui-wrap-pre",
      ]}
    >
      {#if children}
        {@render children({ checked: binding.controller.isChecked() })}
      {:else}
        {label}
      {/if}
    </label>
  {/if}
</div>
