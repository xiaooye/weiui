<!-- Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f9720ae1b853a824 -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { DrawerContext } from "./context.ts";
import { type DrawerCloseProps } from "./types.ts";

let { children, child, class: className, ...rest }: DrawerCloseProps = $props();
const root = DrawerContext.get("DrawerClose");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getCloseProps({ label: children !== undefined ? null : undefined }), rest), class: [className] } })}
{:else}
  <button
    {...partProps(root.controller.getCloseProps({ label: children !== undefined ? null : undefined }), rest)}
    class={[className]}
  >
    {#if children}
      {@render children()}
    {:else}
      <Glyph name="close" />
    {/if}
  </button>
{/if}
