<!-- Generated from packages/core/src/blueprint/components/card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 0750c062ede38aa5 -->
<!--
@component
Content that belongs together, on a surface of its own. What is given as its `picture` fills it, behind all the rest: not with `asChild`.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { addStyle } from "../../binding/core.svelte.ts";
import { type CardProps } from "./types.ts";

let {
  tint,
  scheme,
  padding,
  flush = false,
  variant: explicitVariant,
  picture,
  children,
  child,
  class: className,
  ...rest
}: CardProps = $props();
const env = useConfig();
const variant = $derived(
  explicitVariant === undefined ? (env().defaults?.Card?.variant ?? "elevated") : explicitVariant,
);
/** The classes of its variants, by prop and value. */
const variants = {
  variant: {
    elevated: "",
    outlined: "wui-card--outlined",
    filled: "wui-card--filled",
    flat: "wui-card--flat",
  },
} as const;
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("card", "root", { variant }), ...rest, class: [
    "wui-card",
    (tint !== undefined) && "wui-card--tinted",
    (scheme === "dark") && "wui-card--dark",
    (scheme === "dark") && "dark",
    picture !== undefined && "wui-card--pictured",
    flush && "wui-card--flush",
    padding !== undefined && `wui-p-${padding}`,
    variants.variant[variant],
    className,
  ] }, { "--wui-card-tint": tint }) })}
{:else}
  <div
    {...semanticPart("card", "root", { variant })}
    {...rest}
    class={[
      "wui-card",
      (tint !== undefined) && "wui-card--tinted",
      (scheme === "dark") && "wui-card--dark",
      (scheme === "dark") && "dark",
      picture !== undefined && "wui-card--pictured",
      flush && "wui-card--flush",
      padding !== undefined && `wui-p-${padding}`,
      variants.variant[variant],
      className,
    ]}
    style:--wui-card-tint={tint}
  >
    {#if picture !== undefined}
      <div class="wui-card__picture">
        {@render picture?.()}
      </div>
    {/if}{@render children?.()}
  </div>
{/if}
