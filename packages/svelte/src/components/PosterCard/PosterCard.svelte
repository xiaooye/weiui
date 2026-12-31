<!-- Generated from packages/core/src/blueprint/components/poster-card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 34d6441e6f9b6607 -->
<!--
@component
An upright cover that fills its frame, or one drawn from its title, with the title on or below it. A press anywhere on it is that of its title; one on the cover can be the `action`'s.
-->
<script lang="ts">
import {
  createFeedCardController,
  feedCardStrings as feedCardDefaults,
  type ListItemAction,
  listItemStrings as listItemDefaults,
  nameHueOf,
  readDirection,
  watchStills,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { whileOn } from "../../binding/page.svelte.ts";
import { PosterCardContext } from "./context.ts";
import { type PosterCardProps } from "./types.ts";

let {
  disabled = false,
  href,
  external,
  selected = false,
  current = false,
  title,
  titleLines = 2,
  titleRoom,
  showAction = false,
  read = false,
  lift = false,
  titleAt = "below",
  description,
  ratio,
  badge,
  progress,
  onSelect,
  picture,
  stills,
  action,
  controls,
  aside,
  children,
  trailing,
  class: className,
  ...rest
}: PosterCardProps = $props();
const env = useConfig();
let elementElement: HTMLElement | null = $state(null);
let stillsElement: HTMLElement | null = $state(null);
const binding = bindController(() =>
  createFeedCardController<ListItemAction<string>>({
    disabled: () => disabled,
    href: () => href,
    external: () => external,
    onSelect: onSelect !== undefined ? () => onSelect?.() : undefined,
    selected: () => selected,
    current: () => current,
    direction: readDirection,
    locale: () => env().locale,
    strings: () => env().strings?.feedCard,
  }),
);
PosterCardContext.set(binding);
whileOn(
  () => stills !== undefined,
  () => watchStills(stillsElement, elementElement),
);
whileOn(
  () => selected,
  () => binding.controller.markSelected(elementElement),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={elementElement}
  class={[
    "wui-list-item",
    "wui-poster-card",
    ((href !== undefined) || onSelect !== undefined) && "wui-list-item--pressable",
    current && "wui-list-item--current",
    read && "wui-list-item--read",
    lift && "wui-poster-card--lift",
    (titleAt === "on") && "wui-poster-card--on",
    picture !== undefined && "wui-poster-card--pictured",
    stills !== undefined && "wui-poster-card--stills",
    showAction && "wui-poster-card--acting",
    className,
  ]}
  style:--wui-poster-card-ratio={ratio}
  style:--wui-poster-card-title-room={titleRoom}
  style:--wui-poster-card-hue={nameHueOf((typeof title === "function" ? undefined : title) ?? "")}
>
  {#if binding.controller.getElement() === "a"}
    <a
      {...partProps(binding.controller.getLinkProps())}
      class={["wui-list-item__link", "wui-poster-card__title"]}
    >
      <span class="wui-lines" style:--wui-lines={titleLines}>
        {#if typeof title === "function"}
          {@render title()}
        {:else}
          {(typeof title === "function" ? undefined : title)}
        {/if}
      </span>{#if read}
        {" "}<span class="wui-sr-only">
          {stringsOf(env, "feedCard", feedCardDefaults).read}
        </span>
      {/if}{#if selected}
        {" "}<span class="wui-sr-only">
          {stringsOf(env, "listItem", listItemDefaults).selected}
        </span>
      {/if}
    </a>
  {:else}
    {#if binding.controller.getElement() === "button"}
      <button
        {...partProps(binding.controller.getLinkProps())}
        class={["wui-list-item__link", "wui-poster-card__title"]}
      >
        <span class="wui-lines" style:--wui-lines={titleLines}>
          {#if typeof title === "function"}
            {@render title()}
          {:else}
            {(typeof title === "function" ? undefined : title)}
          {/if}
        </span>{#if read}
          {" "}<span class="wui-sr-only">
            {stringsOf(env, "feedCard", feedCardDefaults).read}
          </span>
        {/if}{#if selected}
          {" "}<span class="wui-sr-only">
            {stringsOf(env, "listItem", listItemDefaults).selected}
          </span>
        {/if}
      </button>
    {:else}
      <div class={["wui-list-item__name", "wui-poster-card__title"]}>
        <span class="wui-lines" style:--wui-lines={titleLines}>
          {#if typeof title === "function"}
            {@render title()}
          {:else}
            {(typeof title === "function" ? undefined : title)}
          {/if}
        </span>{#if read}
          {" "}<span class="wui-sr-only">
            {stringsOf(env, "feedCard", feedCardDefaults).read}
          </span>
        {/if}{#if selected}
          {" "}<span class="wui-sr-only">
            {stringsOf(env, "listItem", listItemDefaults).selected}
          </span>
        {/if}
      </div>
    {/if}
  {/if}<div aria-hidden="true" class="wui-poster-card__drawn">
    {(typeof title === "function" ? undefined : title)}
  </div>{#if picture !== undefined}
    <div class="wui-poster-card__picture">
      {@render picture?.()}
    </div>
  {/if}{#if stills !== undefined}
    <div tabIndex={-1} bind:this={stillsElement} class="wui-poster-card__stills">
      {@render stills?.()}
    </div>
  {/if}{#if typeof badge === "function" || ((typeof badge === "function" ? undefined : badge) !== undefined)}
    <div class="wui-poster-card__badge">
      {#if typeof badge === "function"}
        {@render badge()}
      {:else}
        {(typeof badge === "function" ? undefined : badge)}
      {/if}
    </div>
  {/if}{#if progress !== undefined}
    <div
      role="progressbar"
      aria-label={stringsOf(env, "feedCard", feedCardDefaults).progress}
      aria-valuenow={Math.round(((Math.min(1, Math.max(0, progress))) * 100))}
      class="wui-poster-card__progress"
      style:--wui-poster-card-progress={((Math.min(1, Math.max(0, progress))) * 100) === undefined ? undefined : `${(Math.min(1, Math.max(0, progress))) * 100}%`}
    ></div>
  {/if}{#if action !== undefined}
    <div class="wui-poster-card__action">
      {@render action?.()}
    </div>
  {/if}{#if controls !== undefined}
    <div class="wui-poster-card__controls">
      {@render controls?.()}
    </div>
  {/if}{#if aside !== undefined}
    <div class="wui-poster-card__aside">
      {@render aside?.()}
    </div>
  {/if}{#if children !== undefined}
    <div class="wui-poster-card__lines">
      {@render children?.()}
    </div>
  {/if}{#if description !== undefined}
    <div class="wui-poster-card__description">
      {description}
    </div>
  {/if}{#if trailing !== undefined}
    <div class="wui-poster-card__trailing">
      {@render trailing?.()}
    </div>
  {/if}
</div>
