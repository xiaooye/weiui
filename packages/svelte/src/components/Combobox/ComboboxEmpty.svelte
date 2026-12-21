<!-- Generated from packages/core/src/blueprint/components/combobox.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 69ceb97402d22a82 -->
<!--
@component
What the list shows while no option is left in it.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { ComboboxContext } from "./context.ts";
import { type ComboboxEmptyProps } from "./types.ts";

let { children, child, class: className, ...rest }: ComboboxEmptyProps = $props();
const root = ComboboxContext.get("ComboboxEmpty");
</script>

{#if root.controller.getItems().length === 0}
  {#if child}
    {@render child({ props: { ...partProps(root.controller.getEmptyProps(), rest), class: ["wui-combobox__empty", className] } })}
  {:else}
    <div
      {...partProps(root.controller.getEmptyProps(), rest)}
      class={["wui-combobox__empty", className]}
    >
      {@render children?.()}
    </div>
  {/if}
{/if}
