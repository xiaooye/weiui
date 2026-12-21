<!-- Generated from packages/core/src/blueprint/components/field.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 7fe4156e01ec6851 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { FieldContext } from "./context.ts";
import { type FieldLabelProps } from "./types.ts";

let { children, class: className, ...rest }: FieldLabelProps = $props();
const root = FieldContext.get("FieldLabel");
// Field tells Core whether it holds one.
$effect(() => root.hasFieldLabel.add());
</script>

<label {...partProps(root.controller.getLabelProps(), rest)} class={["wui-label", className]}>
  {@render children?.()}{#if root.controller.getStatus()?.required}
    <span {...partProps(root.controller.getRequiredMarkProps())} class="wui-label__required">
      *
    </span>
  {/if}
</label>
