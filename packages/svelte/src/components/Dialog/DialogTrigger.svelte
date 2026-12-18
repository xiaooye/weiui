<!-- Generated from packages/core/src/blueprint/components/dialog.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 036a5859844ec3a1 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { DialogContext } from "./context.ts";
import { type DialogTriggerProps } from "./types.ts";

let { children, child, class: className, ...rest }: DialogTriggerProps = $props();
const root = DialogContext.get("DialogTrigger");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getTriggerProps(), rest), class: ["wui-dialog__trigger", className] } })}
{:else}
  <button
    {...partProps(root.controller.getTriggerProps(), { type: "button", ...rest })}
    class={["wui-dialog__trigger", className]}
    {@attach diagnosed({"name":"DialogTrigger"}, child !== undefined)}
  >
    {@render children?.()}
  </button>
{/if}
