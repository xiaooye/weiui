<!-- Generated from packages/core/src/blueprint/components/feed-card.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 48cc7431447bda57 -->
<!--
@component
One entry of a feed: who wrote it, its title, a text that folds, its pictures or its clip, small facts and what can be done with it. A press anywhere on it is that of its title; the controls in its slots keep theirs.
-->
<script lang="ts">
import {
  createFeedCardController,
  cssLength,
  feedCardStrings as feedCardDefaults,
  type ListItemAction,
  readDirection,
  spacingInset,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { whileOn } from "../../binding/page.svelte.ts";
import { FeedCardContext } from "./context.ts";
import { type FeedCardProps } from "./types.ts";

let {
  textOpen = $bindable(),
  defaultTextOpen = false,
  disabled = false,
  href,
  external,
  selected = false,
  current = false,
  expanded,
  swipeStart,
  swipeEnd,
  title,
  titleLines,
  titleRoom,
  headingLevel,
  plain = false,
  author,
  source,
  time,
  text,
  textLines,
  mediaRatio,
  mediaWidth,
  flushMedia = false,
  mediaLabel,
  progress,
  facts,
  padding,
  read = false,
  tint,
  density: explicitDensity,
  onTextOpenChange,
  onSelect,
  avatar,
  byline,
  media,
  actions,
  children,
  cover,
  class: className,
  ...rest
}: FeedCardProps = $props();
const env = useConfig();
const density = $derived(
  explicitDensity === undefined ? (env().defaults?.FeedCard?.density ?? "tile") : explicitDensity,
);
let elementElement: HTMLElement | null = $state(null);
let textElement: HTMLElement | null = $state(null);
const textOpenModel = ownerModel(
  () => textOpen,
  (next) => (textOpen = next),
);
const binding = bindController(() =>
  createFeedCardController<ListItemAction<string>>({
    textOpen: () => textOpenModel.current,
    defaultTextOpen: defaultTextOpen,
    onTextOpenChange: (next) => {
      const value = next;
      textOpenModel.set(value);
      onTextOpenChange?.(value);
    },
    disabled: () => disabled,
    href: () => href,
    external: () => external,
    onSelect: onSelect !== undefined ? () => onSelect?.() : undefined,
    selected: () => selected,
    current: () => current,
    expanded: () => expanded,
    swipeStart: () => swipeStart,
    swipeEnd: () => swipeEnd,
    direction: readDirection,
    locale: () => env().locale,
    strings: () => env().strings?.feedCard,
  }),
);
FeedCardContext.set(binding);
whileOn(
  () => selected,
  () => binding.controller.markSelected(elementElement),
);
whileOn(
  () =>
    textLines !== undefined &&
    (typeof text === "function" || (typeof text === "function" ? undefined : text) !== undefined),
  () => binding.controller.observeText(textElement),
);
/** The classes of its variants, by prop and value. */
const variants = {
  density: { row: "wui-feed-card--row", tile: "wui-feed-card--tile", full: "wui-feed-card--full" },
} as const;
</script>

<article
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={elementElement}
  class={[
    "wui-list-item",
    "wui-feed-card",
    !(binding.controller.getElement() === "div") && "wui-list-item--pressable",
    binding.controller.isSwipeable() && "wui-list-item--swipeable",
    read && "wui-list-item--read",
    current && "wui-list-item--current",
    avatar !== undefined && "wui-feed-card--faced",
    media !== undefined && "wui-feed-card--pictured",
    (tint !== undefined) && "wui-feed-card--tinted",
    cover !== undefined && "wui-feed-card--covered",
    (media !== undefined && flushMedia) && "wui-feed-card--flush",
    plain && "wui-feed-card--plain",
    variants.density[density],
    className,
  ]}
  style:--wui-feed-card-ratio={mediaRatio}
  style:--wui-feed-card-media={cssLength(mediaWidth)}
  style:--wui-feed-card-title-room={titleRoom}
  style:--wui-feed-card-tint={tint}
  style:--wui-feed-card-pad={spacingInset(padding)}
>
  {#if binding.controller.getAction("start") !== undefined}
    <div
      {...partProps(binding.controller.getActionProps("start"))}
      class="wui-list-item__action"
    >
      <span class="wui-list-item__action-label">
        {#if binding.controller.getAction("start")?.icon !== undefined}
          {binding.controller.getAction("start")?.icon}
        {/if}{binding.controller.getAction("start")?.label}
      </span>
    </div>
  {/if}{#if binding.controller.getAction("end") !== undefined}
    <div {...partProps(binding.controller.getActionProps("end"))} class="wui-list-item__action">
      <span class="wui-list-item__action-label">
        {#if binding.controller.getAction("end")?.icon !== undefined}
          {binding.controller.getAction("end")?.icon}
        {/if}{binding.controller.getAction("end")?.label}
      </span>
    </div>
  {/if}{#if binding.controller.getElement() === "a"}
    <a
      {...partProps(binding.controller.getLinkProps())}
      class={["wui-list-item__link", "wui-feed-card__title"]}
    >
      {#if typeof title === "function" || ((typeof title === "function" ? undefined : title) !== undefined)}
        <span
          {...partProps(binding.controller.getTitleProps(headingLevel))}
          class={["wui-feed-card__words", (titleLines !== undefined) && "wui-lines"]}
          style:--wui-lines={titleLines}
        >
          {#if typeof title === "function"}
            {@render title()}
          {:else}
            {(typeof title === "function" ? undefined : title)}
          {/if}
        </span>{#if read}
          {" "}<span class="wui-sr-only">
            {stringsOf(env, "feedCard", feedCardDefaults).read}
          </span>
        {/if}
      {:else}
        <span class="wui-sr-only">
          {stringsOf(env, "feedCard", feedCardDefaults).open}
        </span>
      {/if}
    </a>
  {:else}
    {#if binding.controller.getElement() === "button"}
      <button
        {...partProps(binding.controller.getLinkProps())}
        class={["wui-list-item__link", "wui-feed-card__title"]}
      >
        {#if typeof title === "function" || ((typeof title === "function" ? undefined : title) !== undefined)}
          <span
            {...partProps(binding.controller.getTitleProps(headingLevel))}
            class={["wui-feed-card__words", (titleLines !== undefined) && "wui-lines"]}
            style:--wui-lines={titleLines}
          >
            {#if typeof title === "function"}
              {@render title()}
            {:else}
              {(typeof title === "function" ? undefined : title)}
            {/if}
          </span>{#if read}
            {" "}<span class="wui-sr-only">
              {stringsOf(env, "feedCard", feedCardDefaults).read}
            </span>
          {/if}
        {:else}
          <span class="wui-sr-only">
            {stringsOf(env, "feedCard", feedCardDefaults).open}
          </span>
        {/if}
      </button>
    {:else}
      {#if typeof title === "function" || ((typeof title === "function" ? undefined : title) !== undefined)}
        <div class={["wui-list-item__name", "wui-feed-card__title"]}>
          <span
            {...partProps(binding.controller.getTitleProps(headingLevel))}
            class={["wui-feed-card__words", (titleLines !== undefined) && "wui-lines"]}
            style:--wui-lines={titleLines}
          >
            {#if typeof title === "function"}
              {@render title()}
            {:else}
              {(typeof title === "function" ? undefined : title)}
            {/if}
          </span>{#if read}
            {" "}<span class="wui-sr-only">
              {stringsOf(env, "feedCard", feedCardDefaults).read}
            </span>
          {/if}
        </div>
      {/if}
    {/if}
  {/if}{#if avatar !== undefined}
    <div class="wui-feed-card__avatar">
      {@render avatar?.()}
    </div>
  {/if}{#if byline !== undefined || ((author !== undefined) || (source !== undefined) || (time !== undefined))}
    <div class="wui-feed-card__byline">
      {#if byline}
        {@render byline()}
      {:else}
        {#if author !== undefined}
          <span class="wui-feed-card__author">
            {author}
          </span>
        {/if}{#if source !== undefined}
          <span class="wui-feed-card__source">
            {source}
          </span>
        {/if}{#if time !== undefined}
          <span class="wui-feed-card__time">
            {time}
          </span>
        {/if}
      {/if}
    </div>
  {/if}{#if typeof text === "function" || ((typeof text === "function" ? undefined : text) !== undefined)}
    <div
      bind:this={textElement}
      class={[
        "wui-feed-card__text",
        ((textLines !== undefined) && (!binding.controller.isTextOpen())) && "wui-lines",
        (binding.controller.hasFold() && (!binding.controller.isTextOpen())) && "wui-feed-card__text--cut",
      ]}
      style:--wui-lines={textLines}
    >
      {#if typeof text === "function"}
        {@render text()}
      {:else}
        {(typeof text === "function" ? undefined : text)}
      {/if}
    </div>
  {/if}{#if (textLines !== undefined) && binding.controller.hasFold()}
    <button
      {...partProps(binding.controller.getMoreProps())}
      class={[
        "wui-feed-card__more",
        binding.controller.isTextOpen() && "wui-feed-card__more--open",
      ]}
    >
      {binding.controller.getMoreLabel()}
    </button>
  {/if}{#if media !== undefined}
    <div class="wui-feed-card__media">
      {@render media?.()}
    </div>
  {/if}{#if media !== undefined && (mediaLabel !== undefined)}
    <span class="wui-feed-card__label">
      {mediaLabel}
    </span>
  {/if}{#if media !== undefined && (progress !== undefined)}
    <div
      role="progressbar"
      aria-label={stringsOf(env, "feedCard", feedCardDefaults).progress}
      aria-valuenow={Math.round(((Math.min(1, Math.max(0, progress))) * 100))}
      class="wui-feed-card__progress"
      style:--wui-feed-card-progress={((Math.min(1, Math.max(0, progress))) * 100) === undefined ? undefined : `${(Math.min(1, Math.max(0, progress))) * 100}%`}
    ></div>
  {/if}{#if typeof facts === "function" || ((typeof facts === "function" ? undefined : facts) !== undefined)}
    <div class="wui-feed-card__facts">
      {#if typeof facts === "function"}
        {@render facts()}
      {:else}
        {(typeof facts === "function" ? undefined : facts)}
      {/if}
    </div>
  {/if}{#if actions !== undefined}
    <div class="wui-feed-card__actions">
      {@render actions?.()}
    </div>
  {/if}{#if children !== undefined}
    <div class="wui-feed-card__content">
      {@render children?.()}
    </div>
  {/if}{#if cover !== undefined}
    <div class="wui-feed-card__cover">
      {@render cover?.()}
    </div>
  {/if}
</article>
