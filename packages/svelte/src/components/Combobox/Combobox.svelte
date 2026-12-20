<!-- Generated from packages/core/src/blueprint/components/combobox.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 562396c2f84f902e -->
<script lang="ts">
import { createComboboxController } from "@weiui/core";
import { Collection } from "../../binding/collection.svelte.ts";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps, share } from "../../binding/core.svelte.ts";
import { ComboboxContext, ComboboxItems } from "./context.ts";
import { type ComboboxProps } from "./types.ts";

let {
  inputValue = $bindable(),
  defaultInputValue,
  filter,
  openOnFocus = true,
  autoHighlight = false,
  disabled = false,
  id,
  value = $bindable(),
  defaultValue,
  open = $bindable(),
  loop = true,
  name,
  required = false,
  form,
  onInputValueChange,
  onValueChange,
  onOpenChange,
  children,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: ComboboxProps = $props();
const env = useConfig();
const generatedId = $props.id();
let inputElement: HTMLElement | null = $state(null);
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
const items = new Collection("declared", (items) => binding.controller.syncItems(items));
ComboboxItems.set(items);
const binding = bindController(() =>
  createComboboxController({
    inputValue: () => inputValueModel.current,
    defaultInputValue: defaultInputValue,
    onInputValueChange: (next) => {
      const value = next;
      inputValueModel.set(value);
      onInputValueChange?.(value);
    },
    filter: () => filter,
    openOnFocus: () => openOnFocus,
    autoHighlight: () => autoHighlight,
    disabled: () => disabled,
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
    locale: () => env().locale,
    strings: () => env().strings?.combobox,
  }),
);
ComboboxContext.set(
  share(binding, {
    get inputElement() {
      return inputElement;
    },
    set inputElement(element: HTMLElement | null) {
      inputElement = element;
    },
    get name() {
      return name;
    },
    get ariaDescribedbyAttribute() {
      return ariaDescribedbyAttribute;
    },
    get ariaLabelAttribute() {
      return ariaLabelAttribute;
    },
    get ariaLabelledbyAttribute() {
      return ariaLabelledbyAttribute;
    },
  }),
);
</script>

<div {...partProps(binding.controller.getRootProps(), rest)} class={["wui-combobox", className]}>
  {@render children?.({ value: (valueModel.current ?? binding.state.value), inputValue: (inputValueModel.current ?? binding.state.inputValue), open: binding.controller.isOpen() })}{#if name !== undefined}
    <input
      {...partProps(binding.controller.getHiddenInputProps(name, required, disabled), { form: form })}
    />
  {/if}
</div>
