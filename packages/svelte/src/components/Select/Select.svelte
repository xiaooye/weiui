<!-- Generated from packages/core/src/blueprint/components/select.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 3bd3fcf8814219d0 -->
<script lang="ts">
import { announceFormValue, createSelectController } from "@weiui/core";
import { Collection } from "../../binding/collection.svelte.ts";
import { bindController, ownerModel, partProps, share } from "../../binding/core.svelte.ts";
import { useFormReset, useSync } from "../../binding/page.svelte.ts";
import { SelectContext, SelectItems } from "./context.ts";
import { type SelectProps } from "./types.ts";

let {
  id,
  value = $bindable(),
  defaultValue,
  open = $bindable(),
  loop = true,
  name,
  required = false,
  form,
  disabled = false,
  onValueChange,
  onOpenChange,
  children,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: SelectProps = $props();
const generatedId = $props.id();
let triggerElement: HTMLElement | null = $state(null);
let formAnchorElement: HTMLElement | null = $state(null);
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
SelectItems.set(items);
const binding = bindController(() =>
  createSelectController({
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
  }),
);
SelectContext.set(
  share(binding, {
    get triggerElement() {
      return triggerElement;
    },
    set triggerElement(element: HTMLElement | null) {
      triggerElement = element;
    },
    get name() {
      return name;
    },
    get disabled() {
      return disabled;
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
useFormReset(
  () => formAnchorElement,
  () => binding.controller.syncValue(defaultValue ?? ""),
);
useSync(
  () => valueModel.current ?? binding.state.value ?? "",
  () => announceFormValue(formAnchorElement),
);
</script>

<div {...partProps(binding.controller.getRootProps(), rest)} class={["wui-select", className]}>
  {@render children?.({ value: (valueModel.current ?? binding.state.value), open: binding.controller.isOpen() })}{#if name !== undefined}
    <input
      {...partProps(binding.controller.getHiddenInputProps(name, required, disabled), { form: form })}
    />
  {/if}<input
    data-wui-component="select"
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
    value={(valueModel.current ?? binding.state.value) ?? ""}
    bind:this={formAnchorElement}
    class={[required && "wui-sr-only"]}
  />
</div>
