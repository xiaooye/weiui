<!-- Generated from packages/core/src/blueprint/components/autocomplete.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated bd4c2e901a5405e4 -->
<script lang="ts">
import {
  announceFormValue,
  comboboxStrings as comboboxDefaults,
  createAutocompleteController,
  fieldValidityProps,
  formFieldInvalid,
  labelOf,
  sayInRegion,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import {
  bindController,
  ownerModel,
  partProps,
  share,
  withListener,
} from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { focusAfterRender, useFormReset, useSync, whileOn } from "../../binding/page.svelte.ts";
import { FieldContext } from "../Field/context.ts";
import { FormContext } from "../Form/context.ts";
import AutoCompleteList from "./AutoCompleteList.svelte";
import { AutoCompleteContext } from "./context.ts";
import { type AutoCompleteProps } from "./types.ts";

let {
  inputValue = $bindable(),
  defaultInputValue,
  filter,
  openOnFocus = true,
  autoHighlight = true,
  allowCustomValue = false,
  disabled = false,
  loading = false,
  id,
  value = $bindable(),
  defaultValue,
  open = $bindable(),
  loop = false,
  options,
  emptyText,
  name,
  required = false,
  form,
  label,
  placeholder,
  clearable = false,
  onInteractOutside,
  onInputValueChange,
  onValueChange,
  onOpenChange,
  option,
  emptyState,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: AutoCompleteProps = $props();
const env = useConfig();
const generatedId = $props.id();
const fieldContext = FieldContext.optional();
const formContext = FormContext.optional();
let inputElement: HTMLElement | null = $state(null);
let wrapperElement: HTMLElement | null = $state(null);
let statusElement: HTMLElement | null = $state(null);
let formAnchorElement: HTMLElement | null = $state(null);
const inputValueModel = ownerModel(
  () => inputValue,
  (next) => (inputValue = next),
);
const valueModel = ownerModel(
  () => value,
  (next) => (value = next),
);
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
  true,
);
const binding = bindController(() =>
  createAutocompleteController({
    inputValue: () => inputValueModel.current,
    defaultInputValue: defaultInputValue,
    onInputValueChange: (next) => {
      const value = next;
      inputValueModel.set(value);
      onInputValueChange?.(value);
    },
    items: () => options,
    filter: () => filter,
    openOnFocus: () => openOnFocus,
    autoHighlight: () => autoHighlight,
    allowCustomValue: () => allowCustomValue,
    disabled: () => disabled,
    loading: () => loading,
    id: id ?? generatedId,
    value: () => valueModel.current,
    defaultValue: defaultValue,
    onValueChange: (next) => {
      const value = next;
      valueModel.set(value);
      onValueChange?.(value);
    },
    open: () => openModel.current,
    onOpenChange: (next) => {
      const value = next;
      openModel.set(value);
      onOpenChange?.(value);
    },
    closedContent: "unmounted",
    loop: () => loop,
    strings: () => stringsOf(env, "combobox", comboboxDefaults),
    locale: () => env().locale,
  }),
);
AutoCompleteContext.set(
  share(binding, {
    get inputElement() {
      return inputElement;
    },
    set inputElement(element: HTMLElement | null) {
      inputElement = element;
    },
    get wrapperElement() {
      return wrapperElement;
    },
    set wrapperElement(element: HTMLElement | null) {
      wrapperElement = element;
    },
    get onInteractOutside() {
      return onInteractOutside;
    },
  }),
);
useFormReset(
  () => formAnchorElement,
  () => [
    binding.controller.syncValue(defaultValue ?? ""),
    binding.controller.syncInputValue(
      defaultInputValue ?? binding.controller.getSelectedItem()?.label ?? "",
    ),
  ],
);
useSync(
  () => valueModel.current ?? binding.state.value,
  () => announceFormValue(formAnchorElement),
);
whileOn(
  () => binding.controller.isOpen() && loading,
  () => sayInRegion(statusElement, stringsOf(env, "combobox", comboboxDefaults).loading),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  class={["wui-autocomplete", className]}
  {@attach diagnosed({"name":"AutoComplete","label":"AutoComplete","visible":"AutoComplete"})}
>
  <div bind:this={wrapperElement} class="wui-autocomplete__wrapper">
    <input
      {...partProps(fieldValidityProps(binding.controller.getInputProps(), fieldContext?.controller, formFieldInvalid(formContext?.controller, name), { "aria-label": label ?? ariaLabelAttribute, "aria-labelledby": (ariaLabelledbyAttribute ?? undefined), "aria-describedby": (ariaDescribedbyAttribute ?? undefined) }), withListener({ placeholder: placeholder }, "oninput", (event: Event) => {
      if (event.defaultPrevented) return;
      binding.controller.setInputValue((event.currentTarget as HTMLInputElement).value);
      }))}
      bind:this={inputElement}
      class="wui-autocomplete__input"
    />{#if clearable && binding.controller.canClear()}
      <button
        {...partProps(binding.controller.getClearTriggerProps(), withListener({}, "onclick", (event: Event) => {
        if (event.defaultPrevented) return;
        focusAfterRender(inputElement);
        }))}
        class="wui-autocomplete__clear"
      >
        <Glyph name="close" />
      </button>
    {/if}{#if binding.controller.isOpen()}
      <AutoCompleteList>
        <div {...partProps(binding.controller.getContentProps(labelOf(inputElement)))}>
          {#each binding.controller.getItems() as suggestion (suggestion?.value)}
            <div
              {...partProps(binding.controller.getItemProps(binding.controller.indexOf(suggestion?.value)))}
              class="wui-autocomplete__item"
            >
              {#if option}
                {@render option({ option: suggestion })}
              {:else}
                {suggestion?.label}
              {/if}
            </div>
          {/each}
        </div>{#if loading}
          <div class="wui-autocomplete__loading">
            <span aria-hidden="true">
              {stringsOf(env, "combobox", comboboxDefaults).loading}
            </span><span
              {...partProps(binding.controller.getLoadingProps())}
              bind:this={statusElement}
              class="wui-sr-only"
            ></span>
          </div>
        {/if}{#if (!loading) && (binding.controller.getItems().length === 0)}
          {#if emptyState}
            {@render emptyState()}
          {:else}
            <div
              {...partProps(binding.controller.getEmptyProps())}
              class="wui-autocomplete__empty"
            >
              {emptyText ?? stringsOf(env, "combobox", comboboxDefaults).empty}
            </div>
          {/if}
        {/if}
      </AutoCompleteList>
    {/if}
  </div>{#if name !== undefined}
    <input
      {...partProps(binding.controller.getHiddenInputProps(name, required, disabled), { form: form })}
    />
  {/if}<input
    data-wui-component="autocomplete"
    data-part="hiddenInput"
    data-wui-name={name}
    data-wui-control={binding.controller.getInputProps()?.attributes?.id}
    data-required={required ? "" : undefined}
    type={required ? "text" : "hidden"}
    form={form}
    tabindex="-1"
    aria-hidden="true"
    autocomplete="off"
    required={required}
    disabled={disabled}
    value={(valueModel.current ?? binding.state.value)}
    bind:this={formAnchorElement}
    class={[required && "wui-sr-only"]}
  />
</div>
