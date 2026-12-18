<!-- Generated from packages/core/src/blueprint/components/ai/confirmation.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 9c4b45798a923802 -->
<!--
@component
The consumer's editor, shown once Edit was chosen.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { ConfirmationContext } from "./context.ts";
import { type ConfirmationEditorProps } from "./types.ts";

let { children, child, class: className, ...rest }: ConfirmationEditorProps = $props();
const root = ConfirmationContext.get("ConfirmationEditor");
</script>

{#if !root.controller.getEditorProps()?.attributes?.hidden}
  {#if child}
    {@render child({ props: { ...partProps(root.controller.getEditorProps(), rest), class: [className] } })}
  {:else}
    <div {...partProps(root.controller.getEditorProps(), rest)} class={[className]}>
      {@render children?.()}
    </div>
  {/if}
{/if}
