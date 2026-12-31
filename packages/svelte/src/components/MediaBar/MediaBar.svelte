<!-- Generated from packages/core/src/blueprint/components/media-bar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ce81147e3f7c51d1 -->
<!--
@component
What plays, at the foot of an application, in an AppShellDock or anywhere. `onOpen` answers a press on it, `onPrevious` and `onNext` a swipe sideways; give buttons for them too, since not everyone can swipe.
-->
<script lang="ts">
import { createMediaBarController, readDirection } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps, withListener } from "../../binding/core.svelte.ts";
import { useSync, whileOn } from "../../binding/page.svelte.ts";
import Slider from "../Slider/Slider.svelte";
import { MediaBarContext } from "./context.ts";
import { type MediaBarProps } from "./types.ts";

let {
  position,
  duration,
  rate = 0,
  trackKey,
  formatValueText,
  title,
  description,
  openLabel,
  coverSize = 40,
  showTime = false,
  onOpen,
  onPrevious,
  onNext,
  onSeek,
  cover,
  aside,
  middle,
  children,
  "aria-label": ariaLabelAttribute,
  class: className,
  ...rest
}: MediaBarProps = $props();
const env = useConfig();
let wordsElement: HTMLElement | null = $state(null);
let timeElement: HTMLElement | null = $state(null);
const binding = bindController(() =>
  createMediaBarController({
    position: () => position,
    duration: () => duration,
    rate: () => rate,
    trackKey: () => trackKey,
    get formatValueText() {
      return formatValueText;
    },
    onPrevious: onPrevious !== undefined ? () => onPrevious?.() : undefined,
    onNext: onNext !== undefined ? () => onNext?.() : undefined,
    onSeek: (seconds: number) => onSeek?.(seconds),
    direction: readDirection,
    locale: () => env().locale,
    strings: () => env().strings?.mediaBar,
  }),
);
MediaBarContext.set(binding);
whileOn(
  () => true,
  () => binding.controller.holdSwipe(wordsElement),
);
useSync(
  () => (showTime ? binding.controller.getRules() : undefined),
  () => binding.controller.holdTime(timeElement),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), { "aria-label": (ariaLabelAttribute ?? undefined), ...rest })}
  class={[
    "wui-media-bar",
    middle !== undefined && "wui-media-bar--middle",
    className,
  ]}
  style:--wui-media-bar-cover={coverSize}
>
  <div bind:this={wordsElement} class="wui-media-bar__words">
    {#if cover !== undefined}
      <div class="wui-media-bar__cover">
        {@render cover?.()}
      </div>
    {/if}{#if onOpen !== undefined}
      <button
        {...withListener({}, "onclick", (event: Event) => {
        if (event.defaultPrevented) return;
        onOpen?.();
        })}
        type="button"
        class="wui-media-bar__open"
      >
        <span class="wui-media-bar__title">
          {#if typeof title === "function"}
            {@render title()}
          {:else}
            {(typeof title === "function" ? undefined : title)}
          {/if}
        </span>{#if typeof description === "function" || ((typeof description === "function" ? undefined : description) !== undefined)}
          <span class="wui-media-bar__description">
            {#if typeof description === "function"}
              {@render description()}
            {:else}
              {(typeof description === "function" ? undefined : description)}
            {/if}
          </span>
        {/if}{#if openLabel !== undefined}
          <span class="wui-sr-only">
            {openLabel}
          </span>
        {/if}
      </button>
    {:else}
      <div class="wui-media-bar__open">
        <span class="wui-media-bar__title">
          {#if typeof title === "function"}
            {@render title()}
          {:else}
            {(typeof title === "function" ? undefined : title)}
          {/if}
        </span>{#if typeof description === "function" || ((typeof description === "function" ? undefined : description) !== undefined)}
          <span class="wui-media-bar__description">
            {#if typeof description === "function"}
              {@render description()}
            {:else}
              {(typeof description === "function" ? undefined : description)}
            {/if}
          </span>
        {/if}
      </div>
    {/if}{#if aside !== undefined}
      <div data-part="actions" class="wui-media-bar__aside">
        {@render aside?.()}
      </div>
    {/if}
  </div>{#if middle !== undefined}
    <div data-part="actions" class="wui-media-bar__middle">
      {@render middle?.()}
    </div>
  {/if}{#if showTime || children !== undefined}
    <div class="wui-media-bar__end">
      {#if showTime}
        <div class="wui-media-bar__time">
          <span bind:this={timeElement}></span><span aria-hidden="true">
            /
          </span><span>
            {binding.controller.getDurationText()}
          </span>
        </div>
      {/if}{#if children !== undefined}
        <div data-part="actions" class="wui-media-bar__actions">
          {@render children?.()}
        </div>
      {/if}
    </div>
  {/if}{#if duration !== undefined}
    <div class="wui-media-bar__line">
      <Slider variant="line" label={binding.controller.getProgressLabel()} value={position ?? 0} max={duration} rate={rate ?? 0} readOnly={!onSeek !== undefined} trackKey={trackKey} formatValueText={binding.controller.formatValueText} formatHint={binding.controller.formatTime} showTooltip={onSeek !== undefined} onValueCommit={binding.controller.seek} />
    </div>
  {/if}
</div>
