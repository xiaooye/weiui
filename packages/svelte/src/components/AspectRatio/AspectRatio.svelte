<!-- Generated from packages/core/src/blueprint/components/aspect-ratio.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated fdddf4609303d7b8 -->
<!--
@component
Holds its content to one ratio of width to height.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { addStyle } from "../../binding/core.svelte.ts";
import { type AspectRatioProps } from "./types.ts";

let {
  ratio = 1.7777777777777777,
  children,
  child,
  class: className,
  ...rest
}: AspectRatioProps = $props();
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("aspect-ratio", "root"), ...rest, class: ["wui-aspect-ratio", className] }, { "aspect-ratio": ratio }) })}
{:else}
  <div
    {...semanticPart("aspect-ratio", "root")}
    {...rest}
    class={["wui-aspect-ratio", className]}
    style:aspect-ratio={ratio}
  >
    {@render children?.()}
  </div>
{/if}
