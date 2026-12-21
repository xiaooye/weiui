<!-- Generated from packages/core/src/blueprint/components/ai/confirmation.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 4851a9330585185e -->
<!--
@component
Approves: last in order; a danger button when destructive; inert while the arguments stream.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { ConfirmationContext } from "./context.ts";
import { type ConfirmationApproveProps } from "./types.ts";

let { children, class: className, ...rest }: ConfirmationApproveProps = $props();
const root = ConfirmationContext.get("ConfirmationApprove");
</script>

{#if root.controller.isPending()}
  <button
    {...partProps(root.controller.getApproveProps(), rest)}
    class={[className]}
    {@attach diagnosed({"name":"ConfirmationApprove","visible":"ConfirmationApprove"})}
  >
    {#if children}
      {@render children()}
    {:else}
      {root.controller.getLabels()?.approve}
    {/if}
  </button>
{/if}
