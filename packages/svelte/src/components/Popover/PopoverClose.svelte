<!-- Generated from packages/core/src/blueprint/components/popover.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ea2ed0fc0a804a0c -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { PopoverContext } from "./context.ts";
import { type PopoverCloseProps } from "./types.ts";

let { children, child, class: className, ...rest }: PopoverCloseProps = $props();
const root = PopoverContext.get("PopoverClose");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getCloseProps({ label: (child !== undefined || children !== undefined) ? null : undefined }), rest), class: ["wui-popover__close", className] } })}
{:else}
  <button
    {...partProps(root.controller.getCloseProps({ label: (child !== undefined || children !== undefined) ? null : undefined }), rest)}
    class={["wui-popover__close", className]}
    {@attach diagnosed({"name":"PopoverClose","visible":"PopoverClose"}, child !== undefined)}
  >
    {#if children}
      {@render children()}
    {:else}
      <Glyph name="close" />
    {/if}
  </button>
{/if}
