<!-- Generated from packages/core/src/blueprint/components/text.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ab3e00cda1bf3795 -->
<!--
@component
Body text in one of the type scale's sizes and colours.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type TextProps } from "./types.ts";

let {
  size = "base",
  color = "foreground",
  weight,
  leading,
  numeric = false,
  lines,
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
    (focus !== undefined) && "wui-text--turn",
    (focus === false) && "wui-text--waiting",
    (lines !== undefined) && "wui-lines",
    className,
  ]}
  style:--wui-lines={lines}
>
  {@render children?.()}
</svelte:element>
