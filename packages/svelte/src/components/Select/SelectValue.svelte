<!-- Generated from packages/core/src/blueprint/components/select.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 5c131a902cb90007 -->
<!--
@component
What the trigger reads: the chosen option's label, or the placeholder.
-->
<script lang="ts">
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { SelectContext } from "./context.ts";
import { type SelectValueProps } from "./types.ts";

let { placeholder, class: className, ...rest }: SelectValueProps = $props();
const env = useWeiUI();
const root = SelectContext.get("SelectValue");
</script>

<span
  {...rest}
  class={[
    "wui-select__value",
    !root.controller.getSelectedItem()?.label && "wui-select__value--placeholder",
    className,
  ]}
>
  {root.controller.getSelectedItem()?.label || (placeholder ?? env.strings("select")?.placeholder)}
</span>
