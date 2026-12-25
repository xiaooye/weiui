<!-- Generated from packages/core/src/blueprint/components/heading.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 7df1604a853b75f6 -->
<!--
@component
A heading of a given level, `h1` to `h6`.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type HeadingProps } from "./types.ts";

let { level = 2, size, lines, children, class: className, ...rest }: HeadingProps = $props();
</script>

<svelte:element
  this={`h${level}`}
  {...semanticPart("heading", "root")}
  {...rest}
  class={[
    "wui-heading",
    !(size !== undefined) && level !== undefined && `wui-heading--${level}`,
    size !== undefined && `wui-heading--${size}`,
    (lines !== undefined) && "wui-lines",
    className,
  ]}
  style:--wui-lines={lines}
>
  {@render children?.()}
</svelte:element>
