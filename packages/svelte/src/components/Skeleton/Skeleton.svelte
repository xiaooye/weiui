<!-- Generated from packages/core/src/blueprint/components/skeleton.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated facc3a7008fcf819 -->
<!--
@component
Where content is still loading: one block, or `count` of them; its content once `visible` is off.
-->
<script lang="ts">
import { cssLength, semanticPart } from "@weiui/core";
import { type SkeletonProps } from "./types.ts";

let {
  variant = "rect",
  visible = true,
  width,
  height,
  count = 1,
  children,
  class: className,
  ...rest
}: SkeletonProps = $props();
</script>

{#if !visible}
  {@render children?.()}
{:else}
  {#each Array.from({ length: count }, (_, at) => at + 1) as line (line)}
    <div
      {...semanticPart("skeleton", "root")}
      {...rest}
      aria-hidden="true"
      class={[
        "wui-skeleton",
        (variant === "text") && "wui-skeleton--text",
        (variant === "circle") && "wui-skeleton--circle",
        className,
      ]}
      style:inline-size={cssLength(width)}
      style:block-size={cssLength(height)}
    ></div>
  {/each}
{/if}
