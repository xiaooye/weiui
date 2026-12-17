<script lang="ts">
import { selectContext } from "./context.ts";
import type { SelectValueProps } from "./types.ts";

let { placeholder = "Select..." }: SelectValueProps = $props();

const select = selectContext.get("SelectValue");
const label = $derived(select.state && select.controller.getSelectedItem()?.label);
</script>

<span class={{ "wui-select__value--placeholder": !label }}>{label || placeholder}</span>
