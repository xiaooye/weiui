<script lang="ts">
import { createComboboxController } from "@weiui/core";
import { bindController } from "../../binding.svelte.ts";
import { ListboxOptions } from "../../listbox.svelte.ts";
import { comboboxContext } from "./context.ts";
import type { ComboboxProps } from "./types.ts";

let {
  defaultValue = "",
  value = $bindable(),
  onValueChange,
  defaultInputValue,
  inputValue = $bindable(),
  onInputValueChange,
  onOpenChange,
  name,
  required = false,
  id,
  class: className,
  children,
  ...rest
}: ComboboxProps = $props();

const uid = $props.id();
const combobox = bindController(() =>
  createComboboxController({
    id: id ?? `combobox-${uid}`,
    defaultValue,
    value: () => value,
    onValueChange: (next) => {
      value = next;
      onValueChange?.(next);
    },
    defaultInputValue,
    inputValue: () => inputValue,
    onInputValueChange: (next) => {
      inputValue = next;
      onInputValueChange?.(next);
    },
    onOpenChange: (next) => onOpenChange?.(next),
    openOnFocus: true,
  }),
);
const options = new ListboxOptions("combobox", combobox.controller);
let input: HTMLElement | undefined = $state();

comboboxContext.set({
  ...combobox,
  get state() {
    return combobox.state;
  },
  options,
  get input() {
    return input;
  },
  set input(element) {
    input = element;
  },
});

const root = $derived(combobox.part((c) => c.getRootProps(), rest));
const hiddenInput = $derived(
  name === undefined ? undefined : combobox.part((c) => c.getHiddenInputProps(name, required)),
);
</script>

<div {...root} class={["wui-combobox", className]}>
  {@render children?.()}
  {#if hiddenInput}<input {...hiddenInput} />{/if}
</div>
