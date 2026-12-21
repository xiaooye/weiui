<!-- Generated from packages/core/src/blueprint/components/ai/code-block.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 5fd9ca695e00e38f -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { CodeBlockContext } from "./context.ts";
import { type CodeBlockHeaderProps } from "./types.ts";

let { children, child, class: className, ...rest }: CodeBlockHeaderProps = $props();
const root = CodeBlockContext.get("CodeBlockHeader");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getHeaderProps(), rest), class: [className] } })}
{:else}
  <div {...partProps(root.controller.getHeaderProps(), rest)} class={[className]}>
    {@render children?.()}
  </div>
{/if}
