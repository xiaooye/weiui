<!-- Generated from packages/core/src/blueprint/components/ai/confirmation.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 8ddc920af7fb2d93 -->
<!--
@component
The decision, once made ("Approved", "Denied" or "Edited", unless its content replaces it); focus moves here when it was on a button that went.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { ConfirmationContext } from "./context.ts";
import { type ConfirmationResultProps } from "./types.ts";

let { children, class: className, ...rest }: ConfirmationResultProps = $props();
const root = ConfirmationContext.get("ConfirmationResult");
</script>

{#if !root.controller.getResultProps()?.attributes?.hidden}
  <p {...partProps(root.controller.getResultProps(), rest)} class={[className]}>
    {#if children}
      {@render children()}
    {:else}
      {root.controller.getResultText()}
    {/if}
  </p>
{/if}
