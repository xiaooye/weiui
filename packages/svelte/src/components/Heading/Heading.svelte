<!-- Generated from packages/core/src/blueprint/components/heading.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 7173b46f67da2457 -->
<!--
@component
A heading of a given level, `h1` to `h6`.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type HeadingProps } from "./types.ts";

let { level = 2, children, class: className, ...rest }: HeadingProps = $props();
</script>

<svelte:element
  this={`h${level}`}
  {...semanticPart("heading", "root")}
  {...rest}
  class={[
    "wui-heading",
    level !== undefined && `wui-heading--${level}`,
    className,
  ]}
>
  {@render children?.()}
</svelte:element>
