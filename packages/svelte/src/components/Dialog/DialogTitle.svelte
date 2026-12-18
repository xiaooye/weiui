<!-- Generated from packages/core/src/blueprint/components/dialog.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 4b154fd17df2b7cf -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { DialogContext } from "./context.ts";
import { type DialogTitleProps } from "./types.ts";

let { children, child, class: className, ...rest }: DialogTitleProps = $props();
const root = DialogContext.get("DialogTitle");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getTitleProps(), rest), class: ["wui-dialog__title", className] } })}
{:else}
  <h2
    {...partProps(root.controller.getTitleProps(), rest)}
    class={["wui-dialog__title", className]}
  >
    {@render children?.()}
  </h2>
{/if}
