<!-- Generated from packages/core/src/blueprint/components/ai/confirmation.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ad1affd67ac30955 -->
<!--
@component
The safe choice: first in order, first to take focus.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { ConfirmationContext } from "./context.ts";
import { type ConfirmationDenyProps } from "./types.ts";

let { children, class: className, ...rest }: ConfirmationDenyProps = $props();
const root = ConfirmationContext.get("ConfirmationDeny");
</script>

{#if root.controller.isPending()}
  <button
    {...partProps(root.controller.getDenyProps(), rest)}
    class={[className]}
    {@attach diagnosed({"name":"ConfirmationDeny","visible":"ConfirmationDeny"})}
  >
    {#if children}
      {@render children()}
    {:else}
      {root.controller.getLabels()?.deny}
    {/if}
  </button>
{/if}
