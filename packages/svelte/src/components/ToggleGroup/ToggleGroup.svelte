<!-- Generated from packages/core/src/blueprint/components/toggle-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 6391556ca33e4c8c -->
<script lang="ts">
import {
  announceFormValue,
  createToggleGroupController,
  fieldValidityProps,
  formFieldInvalid,
  readDirection,
  type ToggleGroupValue,
} from "@weiui/core";
import { Collection } from "../../binding/collection.svelte.ts";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { useFormReset, useSync } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { ToggleGroupContext, type ToggleGroupItemFields, ToggleGroupItems } from "./context.ts";
import { type ToggleGroupProps } from "./types.ts";

let {
  id,
  type = "single",
  value = $bindable(),
  defaultValue,
  deselectable = true,
  disabled = false,
  orientation = "horizontal",
  label,
  name,
  form,
  required = false,
  variant: explicitVariant,
  size: explicitSize,
  fullWidth: explicitFullWidth,
  onValueChange,
  children,
  class: className,
  ...rest
}: ToggleGroupProps = $props();
const env = useConfig();
const variant = $derived(
  explicitVariant === undefined
    ? (env().defaults?.ToggleGroup?.variant ?? "segmented")
    : explicitVariant,
);
const size = $derived(
  explicitSize === undefined ? (env().defaults?.ToggleGroup?.size ?? "md") : explicitSize,
);
const fullWidth = $derived(
  explicitFullWidth === undefined
    ? (env().defaults?.ToggleGroup?.fullWidth ?? false)
    : explicitFullWidth,
);
const generatedId = $props.id();
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
let formAnchorElement: HTMLElement | null = $state(null);
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const items = new Collection<ToggleGroupItemFields>("props", () => {});
ToggleGroupItems.set(items);
const binding = bindController(() =>
  createToggleGroupController({
    id: id ?? generatedId,
    type: () => type,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = Array.isArray(next) ? [...next] : next;
      valueModel.set(value);
      onValueChange?.(value);
    },
    deselectable: () => deselectable,
    disabled: () => disabled,
    orientation: () => orientation,
    label: () => label,
    firstItem: () => items.fields?.[0]?.value,
    direction: readDirection,
  }),
);
ToggleGroupContext.set(binding);
useFormReset(
  () => formAnchorElement,
  () => binding.controller.syncValue(defaultValue ?? []),
);
useSync(
  () => binding.controller.getPressed(),
  () => announceFormValue(formAnchorElement),
);
/** The classes of its variants, by prop and value. */
const variants = {
  variant: { segmented: "", plain: "wui-toggle-group--plain" },
  size: { sm: "wui-toggle-group--sm", md: "", lg: "wui-toggle-group--lg" },
} as const;
</script>

<div
  {...partProps(fieldValidityProps(binding.controller.getRootProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, name)), rest)}
  class={[
    "wui-toggle-group",
    (orientation === "vertical") && "wui-toggle-group--vertical",
    variants.variant[variant],
    variants.size[size],
    fullWidth && "wui-toggle-group--full-width",
    className,
  ]}
>
  {@render children?.({ value: (valueModel.current ?? ((value) => (Array.isArray(value) ? [...value] : value))(binding.controller.getValue())) })}{#if name !== undefined}
    {#each binding.controller.getPressed() as entry (entry)}
      <input
        data-wui-component="toggle-group"
        data-part="hiddenInput"
        type="hidden"
        name={name}
        form={form}
        value={entry}
        disabled={disabled}
        data-required={required ? "" : undefined}
        aria-hidden="true"
      />
    {/each}
  {/if}<input
    data-wui-component="toggle-group"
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
    value={binding.controller.getPressed()}
    bind:this={formAnchorElement}
    class={[required && "wui-sr-only"]}
  />
</div>
