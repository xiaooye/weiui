<script lang="ts">
import { selectContext } from "./context.ts";
import type { SelectItemProps } from "./types.ts";

let { value, label, disabled, class: className, children, ...rest }: SelectItemProps = $props();

const select = selectContext.get("SelectItem");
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
select.options.declare(option);

// An option takes no focus: the trigger keeps it and points at the highlighted option.
const item = $derived(select.part((c) => c.getItemProps(c.indexOf(value)), rest));
</script>

<div {...item} {@attach select.options.attach(option)} class={["wui-select__item", className]}>
  {@render children?.()}
</div>
