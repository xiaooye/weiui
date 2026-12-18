<!-- Generated from packages/core/src/blueprint/components/card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 8a0cbf069a9f5458 -->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type CardProps } from "./types.ts";

let { variant = "elevated", children, child, class: className, ...rest }: CardProps = $props();
/** The classes of its variants, by prop and value. */
const variants = {
  variant: { elevated: "", outlined: "wui-card--outlined", filled: "wui-card--filled" },
} as const;
</script>

{#if child}
  {@render child({ props: { ...semanticPart("card", "root", { variant }), ...rest, class: ["wui-card", variants.variant[variant], className] } })}
{:else}
  <div
    {...semanticPart("card", "root", { variant })}
    {...rest}
    class={["wui-card", variants.variant[variant], className]}
  >
    {@render children?.()}
  </div>
{/if}
