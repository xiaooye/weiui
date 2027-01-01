<!-- Generated from packages/core/src/blueprint/components/paged-text.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated e5c6e2f77932eea1 -->
<!--
@component
A long text to read, a chapter at a time, as pages, as two side by side or as one scroll. The place of the reader is kept through every change of its letters or its size.
-->
<script lang="ts">
import { createPagedTextController, pagedTextStrings as pagedTextDefaults } from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { useSync, whileOn } from "../../binding/page.svelte.ts";
import { PagedTextContext } from "./context.ts";
import { type PagedTextProps } from "./types.ts";

let {
  chapters,
  defaultPlace,
  onPlaceChange,
  onProgress,
  onNeed,
  onPastEnd,
  layout = "page",
  fontSize,
  lineHeight = 1.75,
  fontFamily,
  measure = 38,
  margin,
  indent = "auto",
  tapZones = "sides",
  line = 0,
  onPress,
  onMiddle,
  marks,
  onMarkPress,
  hits,
  hit,
  pace,
  speed,
  paused = false,
  spoken,
  label,
  children,
  picture,
  selection,
  class: className,
  ...rest
}: PagedTextProps = $props();
const env = useConfig();
let elementElement: HTMLElement | null = $state(null);
const binding = bindController(() =>
  createPagedTextController({
    chapters: () => chapters,
    defaultPlace: defaultPlace,
    get onPlaceChange() {
      return onPlaceChange;
    },
    get onProgress() {
      return onProgress;
    },
    get onNeed() {
      return onNeed;
    },
    get onPastEnd() {
      return onPastEnd;
    },
    layout: () => layout,
    fontSize: () => fontSize,
    lineHeight: () => lineHeight,
    fontFamily: () => fontFamily,
    measure: () => measure,
    margin: () => margin,
    indent: () => indent,
    tapZones: () => tapZones,
    line: () => line,
    get onPress() {
      return onPress;
    },
    get onMiddle() {
      return onMiddle;
    },
    marks: () => marks,
    get onMarkPress() {
      return onMarkPress;
    },
    hits: () => hits,
    hit: () => hit,
    pace: () => pace,
    speed: () => speed,
    paused: () => paused,
    spoken: () => spoken,
    label: () => label,
    locale: () => env().locale,
    strings: () => env().strings?.pagedText,
  }),
);
PagedTextContext.set(binding);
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
useSync(
  () => binding.controller.getPainted(),
  () => binding.controller.paint(),
);
export const turn = binding.controller.turn;
export const goTo = binding.controller.goTo;
export const goToShare = binding.controller.goToShare;
export const getPlace = binding.controller.getPlace;
export const getProgress = binding.controller.getProgress;
export const clearSelection = binding.controller.clearSelection;
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={elementElement}
  class={["wui-paged-text", "wui-fills", className]}
>
  <div {...partProps(binding.controller.getStageProps())} class="wui-paged-text__stage">
    <span
      aria-hidden="true"
      data-wui-component="paged-text"
      data-part="probe"
      class="wui-paged-text__probe"
    >
      国Ag
    </span><div {...partProps(binding.controller.getTrackProps())} class="wui-paged-text__track">
      {#each binding.controller.getChapters() as chapter (chapter?.id)}
        <section
          {...partProps(binding.controller.getChapterProps(chapter))}
          class="wui-paged-text__chapter"
        >
          <div {...partProps(binding.controller.getLayerProps())} class="wui-paged-text__layer"></div><div
            {...partProps(binding.controller.getContentProps(chapter))}
            class="wui-paged-text__content"
          >
            {#if binding.controller.isTitled(chapter)}
              <h2 class="wui-paged-text__title">
                {chapter?.title}
              </h2>
            {/if}{#if chapter?.blocks !== undefined}
              {#each chapter?.blocks ?? [] as block (block?.id)}
                {#if block?.kind === "heading"}
                  <h3
                    {...partProps(binding.controller.getBlockProps(block))}
                    class="wui-paged-text__block"
                  >
                    {#if children !== undefined}
                      {@render children?.({ block: block })}
                    {:else}
                      {block?.text}
                    {/if}
                  </h3>
                {:else}
                  {#if block?.kind === "title"}
                    <h2
                      {...partProps(binding.controller.getBlockProps(block))}
                      class={["wui-paged-text__block", "wui-paged-text__title"]}
                    >
                      {#if children !== undefined}
                        {@render children?.({ block: block })}
                      {:else}
                        {block?.text}
                      {/if}
                    </h2>
                  {:else}
                    {#if block?.kind === "quote"}
                      <blockquote
                        {...partProps(binding.controller.getBlockProps(block))}
                        class="wui-paged-text__block"
                      >
                        {#if children !== undefined}
                          {@render children?.({ block: block })}
                        {:else}
                          {block?.text}
                        {/if}
                      </blockquote>
                    {:else}
                      {#if block?.kind === "line"}
                        <hr
                          {...partProps(binding.controller.getBlockProps(block))}
                          class="wui-paged-text__block"
                        />
                      {:else}
                        {#if block?.kind === "picture"}
                          <figure
                            {...partProps(binding.controller.getBlockProps(block))}
                            class="wui-paged-text__block"
                          >
                            {#if picture !== undefined}
                              {@render picture?.({ block: block })}
                            {:else}
                              <img
                                {...partProps(binding.controller.getPictureProps(block))}
                                class="wui-paged-text__picture"
                              />
                            {/if}{#if block?.text !== undefined}
                              <figcaption class="wui-paged-text__caption">
                                {block?.text}
                              </figcaption>
                            {/if}
                          </figure>
                        {:else}
                          <p
                            {...partProps(binding.controller.getBlockProps(block))}
                            class="wui-paged-text__block"
                          >
                            {#if children !== undefined}
                              {@render children?.({ block: block })}
                            {:else}
                              {block?.text}
                            {/if}
                          </p>
                        {/if}
                      {/if}
                    {/if}
                  {/if}
                {/if}
              {/each}
            {:else}
              {#if chapter?.failed}
                <button
                  {...partProps(binding.controller.getRetryProps(chapter))}
                  class="wui-paged-text__retry"
                >
                  {stringsOf(env, "pagedText", pagedTextDefaults).retry}
                </button>
              {:else}
                <p role="status" class="wui-paged-text__loading">
                  {binding.controller.getLoadingText()}
                </p>
              {/if}
            {/if}
          </div>
        </section>
      {/each}
    </div>
  </div>{#if selection !== undefined}
    {#each binding.controller.getSelection() as selected ("selection")}
      <div
        {...partProps(binding.controller.getSelectionProps(selected))}
        class="wui-paged-text__selection"
      >
        {@render selection?.({ selection: selected })}
      </div>
    {/each}
  {/if}
</div>
