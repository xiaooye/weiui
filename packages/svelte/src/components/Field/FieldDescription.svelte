<!-- Generated from packages/core/src/blueprint/components/field.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 39f7640c5ef9aba1 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { FieldContext } from "./context.ts";
import { type FieldDescriptionProps } from "./types.ts";

let { children, child, class: className, ...rest }: FieldDescriptionProps = $props();
const root = FieldContext.get("FieldDescription");
// Field tells Core whether it holds one.
$effect(() => root.hasFieldDescription.add());
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getDescriptionProps(), rest), class: ["wui-field__description", className] } })}
{:else}
  <p
    {...partProps(root.controller.getDescriptionProps(), rest)}
    class={["wui-field__description", className]}
  >
    {@render children?.()}
  </p>
{/if}
