<!-- Generated from packages/core/src/blueprint/components/heading.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 85b93cf6be55adba -->
<!--
@component
A heading of a given level, `h1` to `h6`.
-->
<script lang="ts">
import { atSize, atSizes, semanticPart } from "@weiui/core";
import { type HeadingProps } from "./types.ts";

let {
  level = 2,
  size,
  at,
  lines,
  wrap,
  align,
  children,
  class: className,
  ...rest
}: HeadingProps = $props();
</script>

<svelte:element
  this={`h${level}`}
  {...semanticPart("heading", "root")}
  {...rest}
  data-at={atSizes(at)}
  class={[
    "wui-heading",
    !(size !== undefined) && level !== undefined && `wui-heading--${level}`,
    size !== undefined && `wui-heading--${size}`,
    (lines !== undefined) && "wui-lines",
    (wrap === "anywhere") && "wui-wrap-anywhere",
    (wrap === "pre-wrap") && "wui-wrap-pre",
    (align === "start") && "wui-text-start",
    (align === "center") && "wui-text-center",
    (align === "end") && "wui-text-end",
    className,
  ]}
  style:--wui-lines={lines}
  style:font-size={atSize(at, size ?? level, "--wui-heading-size")}
  style:font-weight={atSize(at, size ?? level, "--wui-heading-weight")}
>
  {@render children?.()}
</svelte:element>
