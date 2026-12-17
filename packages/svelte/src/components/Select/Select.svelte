<script lang="ts">
import { createSelectController } from "@weiui/core";
import { bindController, partProps } from "../../binding.svelte.ts";
import { ListboxOptions } from "../../listbox.svelte.ts";
import { selectContext } from "./context.ts";
import type { SelectProps } from "./types.ts";

let {
  id,
  defaultValue = "",
  value = $bindable(),
  onValueChange,
  name,
  form,
  required = false,
  children,
}: SelectProps = $props();

const uid = $props.id();
const select = bindController(() =>
  createSelectController({
    id: id ?? `select-${uid}`,
    defaultValue,
    value: () => value,
    onValueChange: (next) => {
      value = next;
      onValueChange?.(next);
    },
  }),
);
const options = new ListboxOptions("select", select.controller);
let trigger: HTMLElement | undefined = $state();

selectContext.set({
  ...select,
  get state() {
    return select.state;
  },
  options,
  get trigger() {
    return trigger;
  },
  set trigger(element) {
    trigger = element;
  },
});

const hiddenInput = $derived(
  name === undefined ? undefined : select.part((c) => c.getHiddenInputProps(name, required)),
);
</script>

{@render children?.()}
{#if hiddenInput}<input {...hiddenInput} {form} />{/if}
