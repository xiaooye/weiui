<!-- Generated from packages/core/src/blueprint/components/lyrics.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ea146863b6152ba1 -->
<!--
@component
The words of a song in the height it is given: the line that is sung stays where the eye is until the reader scrolls. It goes on by itself from `position` at `rate`: give it a new position only as the song starts, stops or jumps, and another `trackKey` for another song.
-->
<script lang="ts">
import { createLyricsController, lyricsStrings as lyricsDefaults } from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { useSync, whileOn } from "../../binding/page.svelte.ts";
import { LyricsContext } from "./context.ts";
import { type LyricsProps } from "./types.ts";

let {
  lines,
  position,
  rate = 0,
  trackKey,
  offset = 0,
  eye = 0.4,
  label,
  foundLine,
  large = false,
  onSeek,
  onFollowChange,
  onEyeLineChange,
  children,
  class: className,
  ...rest
}: LyricsProps = $props();
const env = useConfig();
let viewportElement: HTMLElement | null = $state(null);
const binding = bindController(() =>
  createLyricsController({
    lines: () => lines,
    position: () => position,
    rate: () => rate,
    trackKey: () => trackKey,
    offset: () => offset,
    eye: () => eye,
    label: () => label,
    onSeek: onSeek !== undefined ? (position: number) => onSeek?.(position) : undefined,
    onFollowChange: (following: boolean) => onFollowChange?.(following),
    foundLine: () => foundLine,
    onEyeLineChange:
      onEyeLineChange !== undefined
        ? (line: number | undefined) => onEyeLineChange?.(line)
        : undefined,
    locale: () => env().locale,
    strings: () => env().strings?.lyrics,
  }),
);
LyricsContext.set(binding);
whileOn(
  () => true,
  () => binding.controller.watch(viewportElement),
);
useSync(
  () => binding.controller.getRules(),
  () => binding.controller.sync(),
);
useSync(
  () => foundLine,
  () => binding.controller.showFound(),
);
export const resume = binding.controller.resume;
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  class={[
    "wui-lyrics",
    large && "wui-lyrics--lg",
    binding.controller.isTimed() && "wui-lyrics--timed",
    className,
  ]}
>
  <div
    {...partProps(binding.controller.getViewportProps())}
    bind:this={viewportElement}
    class="wui-lyrics__viewport"
  >
    {@render children?.()}{#each lines as line, place (line?.id ?? place)}
      {#if binding.controller.canSeek(line)}
        <button {...partProps(binding.controller.getLineProps(line))} class="wui-lyrics__line">
          <span class="wui-lyrics__text">
            {#if line?.words !== undefined}
              {#each line?.words ?? [] as word, nth (word?.id ?? nth)}
                <span {...partProps(binding.controller.getWordProps())}>
                  {word?.text}
                </span>
              {/each}
            {:else}
              {line?.text}
            {/if}
          </span>{#if line?.translation !== undefined}
            <span
              {...partProps(binding.controller.getTranslationProps())}
              class="wui-lyrics__translation"
            >
              {line?.translation}
            </span>
          {/if}
        </button>
      {:else}
        <div {...partProps(binding.controller.getLineProps(line))} class="wui-lyrics__line">
          <span class="wui-lyrics__text">
            {#if line?.words !== undefined}
              {#each line?.words ?? [] as word, nth (word?.id ?? nth)}
                <span {...partProps(binding.controller.getWordProps())}>
                  {word?.text}
                </span>
              {/each}
            {:else}
              {line?.text}
            {/if}
          </span>{#if line?.translation !== undefined}
            <span
              {...partProps(binding.controller.getTranslationProps())}
              class="wui-lyrics__translation"
            >
              {line?.translation}
            </span>
          {/if}
        </div>
      {/if}
    {/each}
  </div>{#if binding.controller.isTimed() && (!binding.state.following)}
    <button {...partProps(binding.controller.getResumeProps())} class="wui-lyrics__resume">
      <span aria-hidden="true">
        <Glyph name="chevron-down" />
      </span><span>
        {stringsOf(env, "lyrics", lyricsDefaults).resume}
      </span>
    </button>
  {/if}
</div>
