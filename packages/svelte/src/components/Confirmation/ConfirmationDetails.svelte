<!-- Generated from packages/core/src/blueprint/components/ai/confirmation.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 518a7f500911f798 -->
<!--
@component
What the action would do: its arguments, a diff, an "always allow" checkbox.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { ConfirmationContext } from "./context.ts";
import { type ConfirmationDetailsProps } from "./types.ts";

let { children, child, class: className, ...rest }: ConfirmationDetailsProps = $props();
const root = ConfirmationContext.get("ConfirmationDetails");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getDetailsProps(), rest), class: [className] } })}
{:else}
  <div {...partProps(root.controller.getDetailsProps(), rest)} class={[className]}>
    {@render children?.()}
  </div>
{/if}
