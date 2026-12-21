<!-- Generated from packages/core/src/blueprint/components/ai/confirmation.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f056cc1047c2d526 -->
<!--
@component
The description (the confirmation's `description`, unless its content replaces it), then — for a destructive action — "This can't be undone." Both describe the root.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { ConfirmationContext } from "./context.ts";
import { type ConfirmationDescriptionProps } from "./types.ts";

let { children, class: className, style, ...rest }: ConfirmationDescriptionProps = $props();
const root = ConfirmationContext.get("ConfirmationDescription");
let descriptionElement: HTMLElement | null = $state(null);
</script>

{#if children !== undefined || (root.description !== undefined)}
  <p
    {...partProps(root.controller.getDescriptionProps(), { ...rest, style })}
    bind:this={descriptionElement}
    class={[className]}
  >
    {#if children}
      {@render children()}
    {:else}
      {root.description}
    {/if}
  </p>
{/if}{#if !root.controller.getWarningProps()?.attributes?.hidden}
  <p {...partProps(root.controller.getWarningProps(), { style })} class={[className]}>
    {root.controller.getWarningText()}
  </p>
{/if}
