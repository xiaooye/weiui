<!-- Generated from packages/core/src/blueprint/components/ai/confirmation.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated d672816fda812271 -->
<!--
@component
The buttons (Deny, Edit when the owner edits, Approve, unless its content replaces them), while the choice is pending; gone once it is made.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import ConfirmationApprove from "./ConfirmationApprove.svelte";
import ConfirmationDeny from "./ConfirmationDeny.svelte";
import ConfirmationEdit from "./ConfirmationEdit.svelte";
import { ConfirmationContext } from "./context.ts";
import { type ConfirmationActionsProps } from "./types.ts";

let { children, class: className, ...rest }: ConfirmationActionsProps = $props();
const root = ConfirmationContext.get("ConfirmationActions");
</script>

{#if !root.controller.getActionsProps()?.attributes?.hidden}
  <div {...partProps(root.controller.getActionsProps(), rest)} class={[className]}>
    {#if children}
      {@render children()}
    {:else}
      <ConfirmationDeny />{#if root.controller.canEdit()}
        <ConfirmationEdit />
      {/if}<ConfirmationApprove />
    {/if}
  </div>
{/if}
