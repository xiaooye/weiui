<!-- Generated from packages/core/src/blueprint/components/dialog.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 5a85ff0a312c373c -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { DialogContext } from "./context.ts";
import { type DialogDescriptionProps } from "./types.ts";

let { children, child, class: className, ...rest }: DialogDescriptionProps = $props();
const root = DialogContext.get("DialogDescription");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getDescriptionProps(), rest), class: ["wui-dialog__description", className] } })}
{:else}
  <p
    {...partProps(root.controller.getDescriptionProps(), rest)}
    class={["wui-dialog__description", className]}
  >
    {@render children?.()}
  </p>
{/if}
