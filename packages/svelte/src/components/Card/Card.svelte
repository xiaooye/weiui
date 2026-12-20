<!-- Generated from packages/core/src/blueprint/components/card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 0a8b550e1207fab3 -->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { type CardProps } from "./types.ts";

let { variant: explicitVariant, children, child, class: className, ...rest }: CardProps = $props();
const env = useConfig();
const variant = $derived(
  explicitVariant === undefined ? (env().defaults?.Card?.variant ?? "elevated") : explicitVariant,
);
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
