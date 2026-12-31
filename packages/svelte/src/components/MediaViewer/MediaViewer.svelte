<!-- Generated from packages/core/src/blueprint/components/media-viewer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 3e7ddbac38f970f8 -->
<!--
@component
Pictures as large as the window: fingers, wheel and keys make one larger, move it, turn to the next and pull it away. It stands in a Dialog of `size="screen"`.
-->
<script lang="ts">
import { createMediaViewerController } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { useSync, whileOn } from "../../binding/page.svelte.ts";
import { MediaViewerContext } from "./context.ts";
import { type MediaViewerProps } from "./types.ts";

let {
  items,
  at = $bindable(),
  defaultAt = 0,
  layout = "single",
  rtl = false,
  coverAlone = false,
  panes,
  scale = $bindable(),
  defaultScale = 1,
  stripStep = 0.85,
  stripSpeed,
  paused = false,
  overview = $bindable(),
  defaultOverview = false,
  preload = 1,
  playing = $bindable(),
  defaultPlaying = false,
  interval = 5000,
  tapSides = false,
  onTap,
  onPastEnd,
  origin,
  label,
  rail = false,
  scrubber = false,
  pages = false,
  slideshow = false,
  onAtChange,
  onScaleChange,
  onOverviewChange,
  onPlayingChange,
  onClose,
  children,
  overlay,
  actions,
  caption,
  cell,
  class: className,
  ...rest
}: MediaViewerProps = $props();
const env = useConfig();
let elementElement: HTMLElement | null = $state(null);
let overviewElement: HTMLElement | null = $state(null);
const atModel = ownerModel(
  () => at,
  (next) => (at = next),
);
const scaleModel = ownerModel(
  () => scale,
  (next) => (scale = next),
);
const overviewModel = ownerModel(
  () => overview,
  (next) => (overview = next),
);
const playingModel = ownerModel(
  () => playing,
  (next) => (playing = next),
);
const binding = bindController(() =>
  createMediaViewerController({
    items: () => items,
    at: () => atModel.current,
    defaultAt: defaultAt,
    onAtChange: (next) => {
      const value = next;
      atModel.set(value);
      onAtChange?.(value);
    },
    layout: () => layout,
    rtl: () => rtl,
    coverAlone: () => coverAlone,
    panes: () => panes,
    scale: () => scaleModel.current,
    defaultScale: defaultScale,
    onScaleChange: (next) => {
      const value = next;
      scaleModel.set(value);
      onScaleChange?.(value);
    },
    stripStep: () => stripStep,
    stripSpeed: () => stripSpeed,
    paused: () => paused,
    overview: () => overviewModel.current,
    defaultOverview: defaultOverview,
    onOverviewChange: (next) => {
      const value = next;
      overviewModel.set(value);
      onOverviewChange?.(value);
    },
    preload: () => preload,
    playing: () => playingModel.current,
    defaultPlaying: defaultPlaying,
    onPlayingChange: (next) => {
      const value = next;
      playingModel.set(value);
      onPlayingChange?.(value);
    },
    interval: () => interval,
    tapSides: () => tapSides,
    get onTap() {
      return onTap;
    },
    onClose: onClose !== undefined ? () => onClose?.() : undefined,
    get onPastEnd() {
      return onPastEnd;
    },
    get origin() {
      return origin;
    },
    label: () => label,
    locale: () => env().locale,
    strings: () => env().strings?.mediaViewer,
  }),
);
MediaViewerContext.set(binding);
whileOn(
  () => true,
  () => binding.controller.observe(elementElement),
);
useSync(
  () => binding.controller.getRevision(),
  () => binding.controller.rendered(),
);
useSync(
  () => binding.controller.getPacing(),
  () => binding.controller.setPacing(),
);
whileOn(
  () => binding.controller.isOverview(),
  () => binding.controller.observeOverview(overviewElement),
);
export const goTo = binding.controller.goTo;
export const turn = binding.controller.turn;
export const zoomTo = binding.controller.zoomTo;
export const close = binding.controller.close;
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={elementElement}
  class={["wui-media-viewer", "dark", className]}
>
  <div {...partProps(binding.controller.getBackdropProps())} class="wui-media-viewer__backdrop"></div><div {...partProps(binding.controller.getStageProps())} class="wui-media-viewer__stage">
    {#if binding.controller.isStrip()}
      <div {...partProps(binding.controller.getColumnProps())} class="wui-media-viewer__column">
        <div
          {...partProps(binding.controller.getSpaceProps("before"))}
          class="wui-media-viewer__space"
        ></div>{#each binding.controller.getPages() as page (page?.key)}
          <div
            {...partProps(binding.controller.getFrameProps(page))}
            class="wui-media-viewer__frame"
          >
            {#if page?.near}
              {#if children !== undefined}
                {@render children?.({ item: page?.item, index: page?.index })}
              {:else}
                {#if binding.controller.isFailed(page)}
                  <button
                    {...partProps(binding.controller.getRetryProps(page))}
                    class="wui-media-viewer__retry"
                  >
                    ↻
                  </button>
                {:else}
                  <img
                    {...partProps(binding.controller.getPictureProps(page))}
                    class="wui-media-viewer__picture"
                  />
                {/if}
              {/if}{#if overlay !== undefined}
                <div class="wui-media-viewer__overlay">
                  {@render overlay?.({ item: page?.item, index: page?.index })}
                </div>
              {/if}
            {/if}
          </div>
        {/each}<div
          {...partProps(binding.controller.getSpaceProps("after"))}
          class="wui-media-viewer__space"
        ></div>
      </div>
    {:else}
      <div {...partProps(binding.controller.getTrackProps())} class="wui-media-viewer__track">
        {#each binding.controller.getSheets() as sheet (sheet?.key)}
          <div
            {...partProps(binding.controller.getSlideProps(sheet))}
            class="wui-media-viewer__slide"
          >
            <div
              {...partProps(binding.controller.getZoomProps(sheet))}
              class="wui-media-viewer__zoom"
            >
              {#each sheet?.pages ?? [] as page (page?.key)}
                <div
                  {...partProps(binding.controller.getFrameProps(page))}
                  class="wui-media-viewer__frame"
                >
                  {#if page?.near}
                    {#if children !== undefined}
                      {@render children?.({ item: page?.item, index: page?.index })}
                    {:else}
                      {#if binding.controller.isFailed(page)}
                        <button
                          {...partProps(binding.controller.getRetryProps(page))}
                          class="wui-media-viewer__retry"
                        >
                          ↻
                        </button>
                      {:else}
                        <img
                          {...partProps(binding.controller.getPictureProps(page))}
                          class="wui-media-viewer__picture"
                        />
                      {/if}
                    {/if}{#if overlay !== undefined}
                      <div class="wui-media-viewer__overlay">
                        {@render overlay?.({ item: page?.item, index: page?.index })}
                      </div>
                    {/if}
                  {/if}
                </div>
              {/each}
            </div>
          </div>
        {/each}
      </div>
    {/if}
  </div><div class={["wui-media-viewer__bar", "wui-media-viewer__bar--top"]}>
    <span aria-live="polite" class="wui-media-viewer__count">
      {binding.controller.getCountText()}
    </span>{#if actions !== undefined}
      {#each binding.controller.getCurrent() as current}
        <div class="wui-media-viewer__actions">
          {@render actions?.({ item: current?.item, index: current?.index })}
        </div>
      {/each}
    {/if}{#if pages}
      <button
        {...partProps(binding.controller.getPagesProps())}
        class="wui-media-viewer__button"
      >
        ▦
      </button>
    {/if}{#if slideshow}
      <button {...partProps(binding.controller.getPlayProps())} class="wui-media-viewer__button">
        {#if binding.controller.isPlaying()}
          ❚❚
        {:else}
          ▶
        {/if}
      </button>
    {/if}{#if onClose !== undefined}
      <button
        {...partProps(binding.controller.getCloseProps())}
        class="wui-media-viewer__button"
      >
        <Glyph name="close" />
      </button>
    {/if}
  </div>{#if !binding.controller.isStrip()}
    <button
      {...partProps(binding.controller.getPreviousProps())}
      class={["wui-media-viewer__button", "wui-media-viewer__turn"]}
    >
      <Glyph name="chevron-left" />
    </button><button
      {...partProps(binding.controller.getNextProps())}
      class={[
        "wui-media-viewer__button",
        "wui-media-viewer__turn",
        "wui-media-viewer__turn--next",
      ]}
    >
      <Glyph name="chevron-left" />
    </button>
  {/if}<div class={["wui-media-viewer__bar", "wui-media-viewer__bar--bottom"]}>
    {#each binding.controller.getCurrent() as current}
      {#if caption !== undefined || (current?.item?.caption !== undefined)}
        <div class="wui-media-viewer__caption">
          {#if caption !== undefined}
            {@render caption?.({ item: current?.item, index: current?.index })}
          {:else}
            {current?.item?.caption}
          {/if}
        </div>
      {/if}
    {/each}{#if rail}
      <div class="wui-media-viewer__rail">
        {#each binding.controller.getThumbs() as thumb (thumb?.key)}
          <button
            {...partProps(binding.controller.getThumbProps(thumb))}
            class="wui-media-viewer__thumb"
          >
            {#if thumb?.item?.thumbnail !== undefined}
              <img src={thumb?.item?.thumbnail} alt="" decoding="async" />
            {:else}
              {thumb?.index + 1}
            {/if}
          </button>
        {/each}
      </div>
    {/if}{#if scrubber}
      <input {...partProps(binding.controller.getScrubProps())} class="wui-media-viewer__scrub" />
    {/if}
  </div>{#if binding.controller.isOverview()}
    <div
      {...partProps(binding.controller.getOverviewProps())}
      bind:this={overviewElement}
      class="wui-media-viewer__overview"
    >
      <div {...partProps(binding.controller.getCellsProps())} class="wui-media-viewer__cells">
        {#each binding.controller.getCells() as place (place?.key)}
          <button
            {...partProps(binding.controller.getCellProps(place))}
            class="wui-media-viewer__cell"
          >
            {#if cell !== undefined}
              {@render cell?.({ item: place?.item, index: place?.index })}
            {:else}
              {#if place?.item?.thumbnail !== undefined}
                <img src={place?.item?.thumbnail} alt="" decoding="async" />
              {/if}
            {/if}<span class="wui-media-viewer__number">
              {binding.controller.getCellNumber(place)}
            </span>
          </button>
        {/each}
      </div>
    </div>
  {/if}
</div>
