<!-- Generated from packages/core/src/blueprint/components/ai/prompt-input.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated e7aa0ca043fb6010 -->
<!--
@component
Named, described by the hint, sending on Enter. It renders the visually hidden hint after itself unless `hint` is false.
-->
<script lang="ts">
import { supportsFieldSizing } from "@weiui/core/ai";
import { partProps } from "../../binding/core.svelte.ts";
import { useMeasure } from "../../binding/page.svelte.ts";
import { PromptInputContext } from "./context.ts";
import PromptInputHint from "./PromptInputHint.svelte";
import { type PromptInputTextareaProps } from "./types.ts";

let { hint = true, class: className, ...rest }: PromptInputTextareaProps = $props();
const root = PromptInputContext.get("PromptInputTextarea");
let textareaElement: HTMLElement | null = $state(null);
useMeasure(() => textareaElement, "contentHeight", {
  into: (reading) => root.controller.fit(reading),
  while: () => !supportsFieldSizing(),
  style: (measured) => ({
    height: measured.height === undefined ? undefined : `${measured.height}px`,
    "overflow-y": measured.overflowY,
  }),
});
</script>

<textarea
  {...partProps(root.controller.getTextareaProps(), rest)}
  bind:this={textareaElement}
  class={[className]}
></textarea>{#if hint}
  <PromptInputHint />
{/if}
