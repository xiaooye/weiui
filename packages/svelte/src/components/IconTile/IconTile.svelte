<!-- Generated from packages/core/src/blueprint/components/icon-tile.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 3936a8ad7cac1936 -->
<!--
@component
An icon on a small ground of its color: the sign of a service, or of a group of settings.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { addStyle } from "../../binding/core.svelte.ts";
import { type IconTileProps } from "./types.ts";

let {
  color,
  size: explicitSize,
  shape: explicitShape,
  variant: explicitVariant,
  children,
  child,
  class: className,
  ...rest
}: IconTileProps = $props();
const env = useConfig();
const size = $derived(
  explicitSize === undefined ? (env().defaults?.IconTile?.size ?? "md") : explicitSize,
);
const shape = $derived(
  explicitShape === undefined ? (env().defaults?.IconTile?.shape ?? "box") : explicitShape,
);
const variant = $derived(
  explicitVariant === undefined ? (env().defaults?.IconTile?.variant ?? "solid") : explicitVariant,
);
/** The classes of its variants, by prop and value. */
const variants = {
  size: { sm: "wui-icon-tile--sm", md: "", lg: "wui-icon-tile--lg" },
  shape: { box: "", round: "wui-icon-tile--round" },
  variant: { solid: "", soft: "wui-icon-tile--soft" },
} as const;
</script>

{#if child}
  {@render child({ props: addStyle({ "aria-hidden": "true", ...semanticPart("icon-tile", "root"), ...rest, class: [
    "wui-icon-tile",
    variants.size[size],
    variants.shape[shape],
    variants.variant[variant],
    className,
  ] }, { "--wui-icon-tile-color": color }) })}
{:else}
  <span
    aria-hidden="true"
    {...semanticPart("icon-tile", "root")}
    {...rest}
    class={[
      "wui-icon-tile",
      variants.size[size],
      variants.shape[shape],
      variants.variant[variant],
      className,
    ]}
    style:--wui-icon-tile-color={color}
  >
    {@render children?.()}
  </span>
{/if}
