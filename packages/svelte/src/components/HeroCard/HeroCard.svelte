<!-- Generated from packages/core/src/blueprint/components/hero-card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 47aa67bb9e856fdb -->
<!--
@component
The card a page opens with: a picture as its ground, a large title, a few words, how far along it is, and up to three things to do.
-->
<script lang="ts">
import { feedCardStrings as feedCardDefaults, semanticPart } from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { type HeroCardProps } from "./types.ts";

let {
  title,
  headingLevel = 2,
  eyebrow,
  description,
  progress,
  progressLabel,
  size = "lg",
  soft = false,
  tint,
  picture,
  corner,
  leading,
  actions,
  children,
  class: className,
  ...rest
}: HeroCardProps = $props();
const env = useConfig();
</script>

<section
  {...semanticPart("hero-card", "root")}
  {...rest}
  class={[
    "wui-hero-card",
    (picture !== undefined || (tint !== undefined)) && "dark",
    picture !== undefined && "wui-hero-card--pictured",
    (picture !== undefined && soft) && "wui-hero-card--soft",
    leading !== undefined && "wui-hero-card--led",
    !(picture !== undefined || (tint !== undefined)) && "wui-hero-card--plain",
    size !== undefined && `wui-hero-card--${size}`,
    className,
  ]}
  style:--wui-hero-card-tint={tint}
>
  {#if picture !== undefined}
    <div class="wui-hero-card__picture">
      {@render picture?.()}
    </div>
  {/if}{#if corner !== undefined}
    <div class="wui-hero-card__corner">
      {@render corner?.()}
    </div>
  {/if}{#if leading !== undefined}
    <div class="wui-hero-card__leading">
      {@render leading?.()}
    </div>
  {/if}{#if typeof eyebrow === "function" || ((typeof eyebrow === "function" ? undefined : eyebrow) !== undefined)}
    <div class="wui-hero-card__eyebrow">
      {#if typeof eyebrow === "function"}
        {@render eyebrow()}
      {:else}
        {(typeof eyebrow === "function" ? undefined : eyebrow)}
      {/if}
    </div>
  {/if}<svelte:element this={`h${headingLevel}`} class="wui-hero-card__title">
    {#if typeof title === "function"}
      {@render title()}
    {:else}
      {(typeof title === "function" ? undefined : title)}
    {/if}
  </svelte:element>{#if typeof description === "function" || ((typeof description === "function" ? undefined : description) !== undefined)}
    <div class="wui-hero-card__description">
      {#if typeof description === "function"}
        {@render description()}
      {:else}
        {(typeof description === "function" ? undefined : description)}
      {/if}
    </div>
  {/if}{#if progress !== undefined}
    <div
      role="progressbar"
      aria-label={stringsOf(env, "feedCard", feedCardDefaults).progress}
      aria-valuenow={Math.round(((Math.min(1, Math.max(0, progress))) * 100))}
      aria-valuetext={progressLabel}
      class="wui-hero-card__progress"
      style:--wui-hero-card-progress={((Math.min(1, Math.max(0, progress))) * 100) === undefined ? undefined : `${(Math.min(1, Math.max(0, progress))) * 100}%`}
    >
      {progressLabel}
    </div>
  {/if}{#if actions !== undefined}
    <div class="wui-hero-card__actions">
      {@render actions?.()}
    </div>
  {/if}{#if children !== undefined}
    <div class="wui-hero-card__content">
      {@render children?.()}
    </div>
  {/if}
</section>
