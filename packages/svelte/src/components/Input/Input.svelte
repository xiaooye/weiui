<!-- Generated from packages/core/src/blueprint/components/input.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 252c88eeee7c2964 -->
<script lang="ts">
import { createInputController } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { clearInput, useDomProperties, useFormReset } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { InputContext } from "./context.ts";
import { type InputProps } from "./types.ts";

let {
  type,
  purpose,
  value = $bindable(),
  defaultValue,
  maxLength,
  clearable = false,
  showCount = false,
  revealable = false,
  id,
  invalid,
  disabled,
  readOnly = false,
  size: explicitSize,
  variant: explicitVariant,
  onValueChange,
  onEnter,
  onEscape,
  startAddon,
  prefix,
  suffix,
  endAddon,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  style,
  ...rest
}: InputProps = $props();
const env = useConfig();
const size = $derived(
  explicitSize === undefined ? (env().defaults?.Input?.size ?? "md") : explicitSize,
);
const variant = $derived(
  explicitVariant === undefined ? (env().defaults?.Input?.variant ?? "field") : explicitVariant,
);
const fieldContext = FieldContext.optional();
let inputElement: HTMLElement | null = $state(null);
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(() =>
  createInputController({
    type: () => type,
    purpose: () => purpose,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    maxLength: () => maxLength,
    clearable: () => clearable,
    showCount: () => showCount,
    revealable: () => revealable,
    id: () => id,
    describedBy: () => ariaDescribedbyAttribute ?? undefined,
    invalid: () => invalid,
    disabled: () => disabled,
    readOnly: () => readOnly,
    field: () => fieldContext?.controller,
    onClear: () => clearInput(inputElement),
    onEnter: onEnter !== undefined ? (value: string) => onEnter?.(value) : undefined,
    onEscape: onEscape !== undefined ? (value: string) => onEscape?.(value) : undefined,
    locale: () => env().locale,
    strings: () => env().strings?.input,
  }),
);
InputContext.set(binding);
useDomProperties(
  () => inputElement,
  () => ({ defaultValue: defaultValue ?? "" }),
);
useFormReset(
  () => inputElement,
  () => binding.controller.setValue(defaultValue ?? ""),
);
/** The classes of its variants, by prop and value. */
const variants = {
  size: { sm: "wui-input--sm", md: "", lg: "wui-input--lg" },
  variant: { field: "", bare: "wui-input--bare" },
} as const;
</script>

{#if clearable || showCount || binding.controller.hasRevealToggle() || startAddon !== undefined || prefix !== undefined || suffix !== undefined || endAddon !== undefined}
  <div
    {...partProps(binding.controller.getGroupProps(), { style })}
    class={[
      "wui-input-group",
      variants.size[size],
      variants.variant[variant],
      className,
    ]}
  >
    {#if startAddon !== undefined}
      <span class="wui-input-group__addon">
        {@render startAddon?.()}
      </span>
    {/if}{#if prefix !== undefined}
      <span class="wui-input-group__prefix">
        {@render prefix?.()}
      </span>
    {/if}<input
      {...partProps(binding.controller.getInputProps(), withListener({ ...rest, value: binding.controller.getValue(), maxlength: maxLength ?? (rest as Record<string, unknown>).maxlength, readonly: readOnly || (rest as Record<string, unknown>).readonly }, "oninput", (event: Event) => {
      if (event.defaultPrevented) return;
      {
      const next = (event.currentTarget as HTMLInputElement).value;
      valueModel.set(next);
      onValueChange?.(next);
      };
      }))}
      bind:this={inputElement}
      class={[
        "wui-input",
        binding.controller.isDisabled() && "wui-input--disabled",
        (clearable || showCount || binding.controller.hasRevealToggle() || startAddon !== undefined || prefix !== undefined || suffix !== undefined || endAddon !== undefined) && "wui-input--with-addons",
        variants.size[size],
        variants.variant[variant],
      ]}
      {@attach diagnosed({"label":"Input","visible":"Input"})}
    />{#if showCount}
      <span {...partProps(binding.controller.getCountProps())} class="wui-input-group__count">
        {binding.controller.getCountText()}
      </span>
    {/if}{#if binding.controller.hasClearButton()}
      <button {...partProps(binding.controller.getClearProps())} class="wui-input-group__clear">
        <Glyph name="close" />
      </button>
    {/if}{#if binding.controller.hasRevealToggle()}
      <button
        {...partProps(binding.controller.getRevealProps())}
        class="wui-input-group__reveal"
      >
        {#if binding.controller.isRevealed()}
          <Glyph name="eye-off" />
        {:else}
          <Glyph name="eye" />
        {/if}
      </button>
    {/if}{#if suffix !== undefined}
      <span class="wui-input-group__suffix">
        {@render suffix?.()}
      </span>
    {/if}{#if endAddon !== undefined}
      <span class="wui-input-group__addon">
        {@render endAddon?.()}
      </span>
    {/if}
  </div>
{:else}
  <input
    {...partProps(binding.controller.getInputProps(), withListener({ ...{ ...rest, style }, value: binding.controller.getValue(), maxlength: maxLength ?? (rest as Record<string, unknown>).maxlength, readonly: readOnly || (rest as Record<string, unknown>).readonly }, "oninput", (event: Event) => {
    if (event.defaultPrevented) return;
    {
    const next = (event.currentTarget as HTMLInputElement).value;
    valueModel.set(next);
    onValueChange?.(next);
    };
    }))}
    bind:this={inputElement}
    class={[
      "wui-input",
      binding.controller.isDisabled() && "wui-input--disabled",
      (clearable || showCount || binding.controller.hasRevealToggle() || startAddon !== undefined || prefix !== undefined || suffix !== undefined || endAddon !== undefined) && "wui-input--with-addons",
      variants.size[size],
      variants.variant[variant],
      className,
    ]}
    {@attach diagnosed({"label":"Input","visible":"Input"})}
  />
{/if}
