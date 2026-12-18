<!-- Generated from packages/core/src/blueprint/components/badge.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 1c35ca382b9e3fba -->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type BadgeProps } from "./types.ts";

let {
  variant = "solid",
  color = "primary",
  size = "md",
  children,
  child,
  class: className,
  ...rest
}: BadgeProps = $props();
/** The classes of its variants, by prop and value. */
const variants = {
  variant: { solid: "wui-badge--solid", soft: "wui-badge--soft", outline: "wui-badge--outline" },
  color: {
    primary: "",
    destructive: "wui-badge--destructive",
    success: "wui-badge--success",
    warning: "wui-badge--warning",
  },
  size: { sm: "wui-badge--sm", md: "", lg: "wui-badge--lg" },
} as const;
</script>

{#if child}
  {@render child({ props: { ...semanticPart("badge", "root", { variant, size }), ...rest, class: [
    "wui-badge",
    variants.variant[variant],
    variants.color[color],
    variants.size[size],
    className,
  ] } })}
{:else}
  <span
    {...semanticPart("badge", "root", { variant, size })}
    {...rest}
    class={[
      "wui-badge",
      variants.variant[variant],
      variants.color[color],
      variants.size[size],
      className,
    ]}
  >
    {@render children?.()}
  </span>
{/if}
