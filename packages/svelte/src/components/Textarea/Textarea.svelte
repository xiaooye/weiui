<!-- Generated from packages/core/src/blueprint/components/textarea.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 4505d9e65259586e -->
<script lang="ts">
import { createTextareaController } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useDomProperties, useFormReset, useMeasure } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { TextareaContext } from "./context.ts";
import { type TextareaProps } from "./types.ts";

let {
  value = $bindable(),
  defaultValue,
  maxLength,
  autosize = false,
  minRows = 2,
  maxRows = 10,
  id,
  invalid,
  disabled,
  showCount = false,
  size: explicitSize,
  variant: explicitVariant,
  onValueChange,
  onEnter,
  onEscape,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  style,
  ...rest
}: TextareaProps = $props();
const env = useConfig();
const size = $derived(
  explicitSize === undefined ? (env().defaults?.Textarea?.size ?? "md") : explicitSize,
);
const variant = $derived(
  explicitVariant === undefined ? (env().defaults?.Textarea?.variant ?? "field") : explicitVariant,
);
const fieldContext = FieldContext.optional();
let textareaElement: HTMLElement | null = $state(null);
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(() =>
  createTextareaController({
    value: () => valueModel.current,
    defaultValue: defaultValue,
    maxLength: () => maxLength,
    autosize: () => autosize,
    minRows: () => minRows,
    maxRows: () => maxRows,
    id: () => id,
    describedBy: () => ariaDescribedbyAttribute ?? undefined,
    invalid: () => invalid,
    disabled: () => disabled,
    field: () => fieldContext?.controller,
    onEnter: onEnter !== undefined ? (value: string) => onEnter?.(value) : undefined,
    onEscape: onEscape !== undefined ? (value: string) => onEscape?.(value) : undefined,
    locale: () => env().locale,
    strings: () => env().strings?.textarea,
  }),
);
TextareaContext.set(binding);
useDomProperties(
  () => textareaElement,
  () => ({ defaultValue: defaultValue ?? "" }),
);
useFormReset(
  () => textareaElement,
  () => binding.controller.setValue(defaultValue ?? ""),
);
useMeasure(() => textareaElement, "contentHeight", {
  into: (reading) => binding.controller.fit(reading),
  while: () => binding.controller.isAutosize(),
  style: (measured) => ({
    height: measured.height === undefined ? undefined : `${measured.height}px`,
    "overflow-y": measured.overflowY,
  }),
});
/** The classes of its variants, by prop and value. */
const variants = {
  size: { sm: "wui-input--sm", md: "", lg: "wui-input--lg" },
  variant: { field: "", bare: "wui-input--bare" },
} as const;
</script>

{#if showCount}
  <div
    {...partProps(binding.controller.getWrapperProps(), { style })}
    class={["wui-textarea-wrapper", className]}
  >
    <textarea
      {...partProps(binding.controller.getTextareaProps(), withListener({ ...rest, value: binding.controller.getValue(), maxlength: maxLength ?? (rest as Record<string, unknown>).maxlength }, "oninput", (event: Event) => {
      if (event.defaultPrevented) return;
      {
      const next = (event.currentTarget as HTMLInputElement).value;
      valueModel.set(next);
      onValueChange?.(next);
      };
      }))}
      bind:this={textareaElement}
      class={[
        "wui-input",
        showCount && "wui-textarea--with-count",
        variants.size[size],
        variants.variant[variant],
      ]}
      {@attach diagnosed({"label":"Textarea","visible":"Textarea"})}
    ></textarea><span {...partProps(binding.controller.getCountProps())} class="wui-textarea__count">
      {binding.controller.getCountText()}
    </span>
  </div>
{:else}
  <textarea
    {...partProps(binding.controller.getTextareaProps(), withListener({ ...{ ...rest, style }, value: binding.controller.getValue(), maxlength: maxLength ?? (rest as Record<string, unknown>).maxlength }, "oninput", (event: Event) => {
    if (event.defaultPrevented) return;
    {
    const next = (event.currentTarget as HTMLInputElement).value;
    valueModel.set(next);
    onValueChange?.(next);
    };
    }))}
    bind:this={textareaElement}
    class={[
      "wui-input",
      showCount && "wui-textarea--with-count",
      variants.size[size],
      variants.variant[variant],
      className,
    ]}
    {@attach diagnosed({"label":"Textarea","visible":"Textarea"})}
  ></textarea>
{/if}
