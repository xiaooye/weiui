<script lang="ts">
import { comboboxContext } from "./context.ts";
import type { ComboboxItemProps } from "./types.ts";

let { value, label, disabled, class: className, children, ...rest }: ComboboxItemProps = $props();

const combobox = comboboxContext.get("ComboboxItem");
const option = {
  get value() {
    return value;
  },
  get label() {
    return label;
  },
  get disabled() {
    return disabled;
  },
};
combobox.options.declare(option);

// An option takes no focus: the field keeps it and points at the highlighted option.
const item = $derived(combobox.part((c) => c.getItemProps(c.indexOf(value)), rest));
</script>

<div {...item} {@attach combobox.options.attach(option)} class={["wui-combobox__item", className]}>
  {@render children?.()}
</div>
