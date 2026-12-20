<!-- Generated from packages/core/src/blueprint/components/multi-select.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated a2be595ede764754 -->
<script lang="ts">
import {
  announceFormValue,
  createMultiSelectController,
  fieldValidityProps,
  formFieldInvalid,
  type MultiSelectOption,
  multiSelectStrings as multiSelectDefaults,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps, share } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useFormReset, useSync } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import { MultiSelectContext } from "./context.ts";
import MultiSelectList from "./MultiSelectList.svelte";
import { type MultiSelectProps } from "./types.ts";

let {
  id,
  label,
  value = $bindable(),
  defaultValue,
  max,
  creatable = false,
  onCreate,
  disabled = false,
  loading = false,
  loop = false,
  grouped = false,
  options,
  name,
  form,
  required = false,
  placeholder,
  selectAll = false,
  onInteractOutside,
  onValueChange,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: MultiSelectProps = $props();
const env = useConfig();
const generatedId = $props.id();
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
let containerElement: HTMLElement | null = $state(null);
let triggerElement: HTMLElement | null = $state(null);
let formAnchorElement: HTMLElement | null = $state(null);
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const binding = bindController(() =>
  createMultiSelectController<MultiSelectOption>({
    id: id ?? generatedId,
    label: () => label,
    items: () => options,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = [...next];
      valueModel.set(value);
      onValueChange?.(value);
    },
    max: () => max,
    creatable: () => creatable,
    get onCreate() {
      return onCreate;
    },
    disabled: () => disabled,
    loading: () => loading,
    loop: () => loop,
    grouped: () => grouped,
    closedContent: "unmounted",
    locale: () => env().locale,
    strings: () => env().strings?.multiSelect,
  }),
);
MultiSelectContext.set(
  share(binding, {
    get containerElement() {
      return containerElement;
    },
    set containerElement(element: HTMLElement | null) {
      containerElement = element;
    },
    get triggerElement() {
      return triggerElement;
    },
    set triggerElement(element: HTMLElement | null) {
      triggerElement = element;
    },
    get label() {
      return label;
    },
    get loading() {
      return loading;
    },
    get selectAll() {
      return selectAll;
    },
    get onInteractOutside() {
      return onInteractOutside;
    },
  }),
);
useFormReset(
  () => formAnchorElement,
  () => binding.controller.syncValue(defaultValue ?? []),
);
useSync(
  () => binding.controller.getValue(),
  () => announceFormValue(formAnchorElement),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  class={["wui-multi-select", className]}
  {@attach diagnosed({"name":"MultiSelect","label":"MultiSelect","visible":"MultiSelect"})}
>
  <div bind:this={containerElement}>
    <div
      {...partProps(fieldValidityProps(binding.controller.getTriggerProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, name), { "aria-label": label ?? ariaLabelAttribute, "aria-labelledby": (ariaLabelledbyAttribute ?? undefined), "aria-describedby": (ariaDescribedbyAttribute ?? undefined) }))}
      bind:this={triggerElement}
      class="wui-multi-select__trigger"
    >
      {#if !(binding.controller.getValue().length === 0)}
        {#each binding.controller.getValue() as chosen (chosen)}
          <span
            {...partProps(binding.controller.getValueProps(chosen))}
            class="wui-multi-select__tag"
          >
            {binding.controller.labelOf(chosen)}<button
              {...partProps(binding.controller.getValueRemoveProps(chosen))}
              class="wui-multi-select__tag-remove"
            >
              ×
            </button>
          </span>
        {/each}
      {:else}
        <span class="wui-multi-select__placeholder">
          {placeholder ?? stringsOf(env, "multiSelect", multiSelectDefaults).placeholder}
        </span>
      {/if}
    </div>{#if binding.controller.isOpen()}
      <MultiSelectList />
    {/if}
  </div>{#if name !== undefined}
    {#each binding.controller.getValue() as entry (entry)}
      <input
        data-wui-component="multi-select"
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
    data-wui-component="multi-select"
    data-part="hiddenInput"
    data-wui-name={name}
    data-wui-control={binding.controller.getTriggerProps()?.attributes?.id}
    data-required={required ? "" : undefined}
    type={required ? "text" : "hidden"}
    form={form}
    tabindex="-1"
    aria-hidden="true"
    autocomplete="off"
    required={required}
    disabled={disabled}
    value={binding.controller.getValue()}
    bind:this={formAnchorElement}
    class={[required && "wui-sr-only"]}
  />
</div>
