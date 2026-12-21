<!-- Generated from packages/core/src/blueprint/components/ai/confirmation.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 00519614eedf1375 -->
<!--
@component
The title: the confirmation's `title`, unless its content replaces it.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { ConfirmationContext } from "./context.ts";
import { type ConfirmationTitleProps } from "./types.ts";

let { headingLevel = 3, children, class: className, ...rest }: ConfirmationTitleProps = $props();
const root = ConfirmationContext.get("ConfirmationTitle");
</script>

<svelte:element
  this={`h${headingLevel}`}
  {...partProps(root.controller.getTitleProps(), rest)}
  class={[className]}
>
  {#if children}
    {@render children()}
  {:else}
    {root.title}
  {/if}
</svelte:element>
