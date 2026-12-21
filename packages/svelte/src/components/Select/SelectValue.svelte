<!-- Generated from packages/core/src/blueprint/components/select.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 1ec711760fda6a3c -->
<!--
@component
What the trigger reads: the chosen option's label, or the placeholder.
-->
<script lang="ts">
import { selectStrings as selectDefaults } from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { SelectContext } from "./context.ts";
import { type SelectValueProps } from "./types.ts";

let { placeholder, class: className, ...rest }: SelectValueProps = $props();
const env = useConfig();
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
  {root.controller.getSelectedItem()?.label || (placeholder ?? stringsOf(env, "select", selectDefaults)?.placeholder)}
</span>
