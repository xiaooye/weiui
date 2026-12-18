<!-- Generated from packages/core/src/blueprint/components/ai/confirmation.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 40cedae36bbd44f4 -->
<!--
@component
Asks to edit, when the owner listens for `edit`.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { ConfirmationContext } from "./context.ts";
import { type ConfirmationEditProps } from "./types.ts";

let { children, class: className, ...rest }: ConfirmationEditProps = $props();
const root = ConfirmationContext.get("ConfirmationEdit");
</script>

{#if root.controller.isPending() && root.controller.canEdit()}
  <button {...partProps(root.controller.getEditProps(), rest)} class={[className]}>
    {#if children}
      {@render children()}
    {:else}
      {root.controller.getLabels()?.edit}
    {/if}
  </button>
{/if}
