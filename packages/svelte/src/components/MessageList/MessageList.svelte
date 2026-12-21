<!-- Generated from packages/core/src/blueprint/components/ai/message-list.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 696e589daff38fab -->
<!--
@component
Its content is the messages: a `Message` each, given its `index`. The `jumpToLatest` slot replaces the jump button's visible label.
-->
<script lang="ts">
import { createMessageListController } from "@weiui/core/ai";
import { useConfig, useReducedMotion } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import LiveRegions from "../../binding/LiveRegions.svelte";
import { useSync, whileOn } from "../../binding/page.svelte.ts";
import { aiProviderWhenAlone } from "../../binding/provider.svelte.ts";
import { MessageListContext } from "./context.ts";
import { type MessageListProps } from "./types.ts";

let {
  id,
  count,
  total,
  moreHistory = false,
  loadingHistory = false,
  historyThreshold = 400,
  stickThreshold = 48,
  label,
  labelledBy,
  announce,
  onLoadHistory,
  onStuckChange,
  onRequestVisible,
  onLeave,
  children,
  jumpToLatest,
  "aria-describedby": ariaDescribedbyAttribute,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  class: className,
  ...rest
}: MessageListProps = $props();
// Alone, it is its own AI provider: the announcer it speaks through, and its live regions.
const alone = aiProviderWhenAlone(() => announce);
const env = useConfig();
const envReducedMotion = useReducedMotion();
const generatedId = $props.id();
let scrollerElement: HTMLElement | null = $state(null);
let contentElement: HTMLElement | null = $state(null);
const binding = bindController(() =>
  createMessageListController({
    id: id ?? generatedId,
    label: () => label ?? ariaLabelAttribute,
    labelledBy: () => labelledBy ?? ariaLabelledbyAttribute,
    count: () => count,
    total: () => total,
    moreHistory: () => moreHistory,
    loadingHistory: () => loadingHistory,
    historyThreshold: historyThreshold,
    stickThreshold: stickThreshold,
    announce: () => announce ?? env().announce,
    onLoadHistory: () => onLoadHistory?.(),
    onStuckChange: (stuck: boolean) => onStuckChange?.(stuck),
    onRequestVisible: (index: number) => onRequestVisible?.(index),
    onLeave:
      onLeave !== undefined ? (direction: "before" | "after") => onLeave?.(direction) : undefined,
    strings: () => env().strings?.ai,
    locale: () => env().locale,
    announcer: env().announcer,
    reducedMotion: () => envReducedMotion(),
  }),
);
MessageListContext.set(binding);
whileOn(
  () => true,
  () => binding.controller.observe(scrollerElement, contentElement),
);
useSync(
  () => [count, loadingHistory],
  () => binding.controller.sync(),
);
</script>

<div {...partProps(binding.controller.getRootProps(), rest)} class={[className]}>
  <div
    {...partProps(binding.controller.getScrollerProps(), { "aria-describedby": (ariaDescribedbyAttribute ?? undefined) })}
    bind:this={scrollerElement}
  >
    <div {...partProps(binding.controller.getContentProps())} bind:this={contentElement}>
      <div {...partProps(binding.controller.getHistoryStatusProps())}>
        {binding.controller.getHistoryStatusText()}
      </div>{@render children?.()}
    </div>
  </div><button {...partProps(binding.controller.getJumpToLatestProps())}>
    {#if jumpToLatest}
      {@render jumpToLatest()}
    {:else}
      {binding.controller.getJumpToLatestLabel()}
    {/if}
  </button>
</div>{#if alone}
  <LiveRegions announcer={alone} />
{/if}
