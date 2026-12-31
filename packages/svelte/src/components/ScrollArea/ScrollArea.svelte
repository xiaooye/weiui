<!-- Generated from packages/core/src/blueprint/components/scroll-area.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated e486400b63464da7 -->
<!--
@component
A part of the page that scrolls by itself. It fills the height it is given, and remembers which item its reader was at.
-->
<script lang="ts">
import {
  createScrollAreaController,
  cssLength,
  type ScrollPlace,
  scrollAreaStrings as scrollAreaDefaults,
  spacingInset,
} from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { useSync, whileOn } from "../../binding/page.svelte.ts";
import Spinner from "../Spinner/Spinner.svelte";
import { ScrollAreaContext } from "./context.ts";
import { type ScrollAreaProps } from "./types.ts";

let {
  axis = "y",
  restoreKey,
  anchor,
  pull,
  onPull,
  reachMargin = 1200,
  follow,
  label,
  inset,
  gap,
  insetBlock,
  align,
  itemHeight,
  itemWidth,
  maxHeight,
  fade = false,
  fadeSize,
  gutter = false,
  snap,
  controls = false,
  onAnchor,
  onReachEnd,
  onFollowChange,
  children,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  class: className,
  style,
  ...rest
}: ScrollAreaProps = $props();
const env = useConfig();
let viewportElement: HTMLElement | null = $state(null);
let contentElement: HTMLElement | null = $state(null);
const binding = bindController(() =>
  createScrollAreaController({
    axis: () => axis,
    label: () => label ?? ariaLabelAttribute,
    labelledBy: () => ariaLabelledbyAttribute ?? undefined,
    restoreKey: () => restoreKey,
    anchor: () => anchor,
    onAnchor: (place: ScrollPlace) => onAnchor?.(place),
    pull: () => pull,
    get onPull() {
      return onPull;
    },
    onReachEnd: () => onReachEnd?.(),
    reachMargin: () => reachMargin,
    lane: () => axis === "x" && (gap !== undefined || itemWidth !== undefined),
    follow: () => follow,
    onFollowChange: (following: boolean) => onFollowChange?.(following),
  }),
);
ScrollAreaContext.set(binding);
whileOn(
  () => true,
  () => binding.controller.observe(viewportElement, contentElement),
);
useSync(
  () => binding.controller.getRules(),
  () => binding.controller.sync(),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), { style })}
  class={[
    "wui-scroll-area",
    !((axis === "x") || (maxHeight !== undefined)) && "wui-scroll-area--fill",
    (maxHeight !== undefined) && "wui-scroll-area--bounded",
    (controls && (axis === "x")) && "wui-scroll-area--controls",
    ((axis === "x") && ((gap !== undefined) || (itemWidth !== undefined))) && "wui-scroll-area--lane",
    (((axis === "x") && ((gap !== undefined) || (itemWidth !== undefined))) && (align !== undefined)) && align !== undefined && `wui-scroll-area--align-${align}`,
    (((axis === "x") && ((gap !== undefined) || (itemWidth !== undefined))) && (itemHeight !== undefined) && (itemWidth !== undefined)) && "wui-scroll-area--sparing",
    fade && "wui-scroll-area--fade",
    gutter && "wui-scroll-area--gutter",
    snap !== undefined && `wui-scroll-area--snap-${snap}`,
    className,
  ]}
  style:--wui-scroll-area-inset={spacingInset(inset)}
  style:--wui-scroll-area-fade-size={spacingInset(fadeSize)}
  style:max-block-size={cssLength(maxHeight)}
  style:--wui-scroll-area-gap={spacingInset(gap)}
  style:--wui-scroll-area-item={cssLength(itemWidth)}
  style:--wui-scroll-area-item-height={cssLength(itemHeight)}
  style:--wui-scroll-area-inset-block={spacingInset(insetBlock)}
>
  <div
    {...partProps(binding.controller.getViewportProps(), rest)}
    bind:this={viewportElement}
    class="wui-scroll-area__viewport"
  >
    <div
      {...partProps(binding.controller.getContentProps())}
      bind:this={contentElement}
      class="wui-scroll-area__content"
    >
      {@render children?.()}
    </div>
  </div>{#if controls && (axis === "x")}
    <button
      {...partProps(binding.controller.getPreviousProps(), { "aria-label": stringsOf(env, "scrollArea", scrollAreaDefaults).previous })}
      class={["wui-scroll-area__control", "wui-scroll-area__control--previous"]}
    >
      <Glyph name="chevron-left" />
    </button><button
      {...partProps(binding.controller.getNextProps(), { "aria-label": stringsOf(env, "scrollArea", scrollAreaDefaults).next })}
      class={["wui-scroll-area__control", "wui-scroll-area__control--next"]}
    >
      <Glyph name="chevron-left" />
    </button>
  {/if}{#if !(binding.state.refresh === "none")}
    <div {...partProps(binding.controller.getRefreshProps())} class="wui-scroll-area__refresh">
      <Spinner />
    </div>
  {/if}
</div>
