<!-- Generated from packages/core/src/blueprint/components/field.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated fbbddb547b274af9 -->
<!--
@component
Wires its single child, a control of any kind, to the field: its ID, what describes it, its validity, disabled and required state. What the child says of itself stands.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { FieldContext } from "./context.ts";
import { type FieldControlProps } from "./types.ts";

let { child, class: className, ...rest }: FieldControlProps = $props();
const root = FieldContext.get("FieldControl");
</script>

<div {...partProps(root.controller.getControlWrapperProps(), rest)} class={[className]}>
  {@render child?.({ props: { ...partProps(root.controller.getControlProps()) } })}
</div>
