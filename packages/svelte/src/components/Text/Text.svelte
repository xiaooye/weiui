<!-- Generated from packages/core/src/blueprint/components/text.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 8854eb5d30560e77 -->
<!--
@component
Body text in one of the type scale's sizes and colours.
-->
<script lang="ts">
import { semanticPart, spacingInset } from "@weiui/core";
import { type TextProps } from "./types.ts";

let {
  size = "base",
  color = "foreground",
  weight,
  leading,
  numeric = false,
  strike = false,
  padding,
  lines,
  wrap,
  align,
  focus,
  as = "p",
  children,
  class: className,
  ...rest
}: TextProps = $props();
</script>

<svelte:element
  this={`${as}`}
  {...semanticPart("text", "root")}
  {...rest}
  class={[
    "wui-text",
    size !== undefined && `wui-text--${size}`,
    weight !== undefined && `wui-text--weight-${weight}`,
    !(color === "foreground") && color !== undefined && `wui-text--${color}`,
    leading !== undefined && `wui-text--leading-${leading}`,
    numeric && "wui-text--numeric",
    strike && "wui-text--strike",
    (focus !== undefined) && "wui-text--turn",
    (focus === false) && "wui-text--waiting",
    (lines !== undefined) && "wui-lines",
    (wrap === "anywhere") && "wui-wrap-anywhere",
    (wrap === "pre-wrap") && "wui-wrap-pre",
    (align === "start") && "wui-text-start",
    (align === "center") && "wui-text-center",
    (align === "end") && "wui-text-end",
    className,
  ]}
  style:--wui-lines={lines}
  style:padding={spacingInset(padding)}
>
  {@render children?.()}
</svelte:element>
