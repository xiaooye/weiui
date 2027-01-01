<!-- Generated from packages/core/src/blueprint/components/dialog.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated a9f82b0fc0ffca4f -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { DialogContext } from "./context.ts";
import { type DialogCloseProps } from "./types.ts";

let { children, child, class: className, ...rest }: DialogCloseProps = $props();
const root = DialogContext.get("DialogClose");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getCloseProps({ label: (child !== undefined || children !== undefined) ? null : undefined }), rest), class: ["wui-dialog__close", className] } })}
{:else}
  <button
    {...partProps(root.controller.getCloseProps({ label: (child !== undefined || children !== undefined) ? null : undefined }), rest)}
    class={["wui-dialog__close", className]}
    {@attach diagnosed({"name":"DialogClose","visible":"DialogClose"}, child !== undefined)}
  >
    {#if children}
      {@render children()}
    {:else}
      <Glyph name="close" />
    {/if}
  </button>
{/if}
