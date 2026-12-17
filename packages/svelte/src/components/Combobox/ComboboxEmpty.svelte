<script lang="ts">
import { comboboxContext } from "./context.ts";
import type { ComboboxEmptyProps } from "./types.ts";

let { children, ...rest }: ComboboxEmptyProps = $props();

const combobox = comboboxContext.get("ComboboxEmpty");
</script>

<div {...combobox.part((c) => c.getEmptyProps(), rest)}>{@render children?.()}</div>
