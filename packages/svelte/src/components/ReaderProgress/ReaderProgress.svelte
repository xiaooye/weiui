<!-- Generated from packages/core/src/blueprint/components/reader-progress.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated c1ea7a00ef17a071 -->
<!--
@component
The line at the foot of a reader: the chapter, how far it is, what is left, and all of the book as a thread to pull.
-->
<script lang="ts">
import { createReaderProgressController } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { ReaderProgressContext } from "./context.ts";
import { type ReaderProgressProps } from "./types.ts";

let {
  value,
  formatValue,
  onSeek,
  onPull,
  step = 0.001,
  chapter,
  remaining,
  quiet = false,
  class: className,
  ...rest
}: ReaderProgressProps = $props();
const env = useConfig();
const binding = bindController(() =>
  createReaderProgressController({
    value: () => value,
    get formatValue() {
      return formatValue;
    },
    get onSeek() {
      return onSeek;
    },
    get onPull() {
      return onPull;
    },
    step: () => step,
    locale: () => env().locale,
    strings: () => env().strings?.readerProgress,
  }),
);
ReaderProgressContext.set(binding);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  class={[
    "wui-reader-progress",
    quiet && "wui-reader-progress--quiet",
    className,
  ]}
>
  {#if !quiet}
    <div class="wui-reader-progress__words">
      <span class="wui-reader-progress__chapter">
        {#if binding.controller.getPulledText() !== undefined}
          {binding.controller.getPulledText()}
        {:else}
          {chapter}
        {/if}
      </span>{#if remaining !== undefined}
        <span class="wui-reader-progress__remaining">
          {remaining}
        </span>
      {/if}<span class="wui-reader-progress__share">
        {binding.controller.getText()}
      </span>
    </div>
  {/if}{#if binding.controller.canSeek()}
    <input {...partProps(binding.controller.getLineProps())} class="wui-reader-progress__line" />
  {:else}
    <div {...partProps(binding.controller.getLineProps())} class="wui-reader-progress__line"></div>
  {/if}
</div>
