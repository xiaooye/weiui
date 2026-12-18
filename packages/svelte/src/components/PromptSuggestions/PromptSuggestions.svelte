<!-- Generated from packages/core/src/blueprint/components/ai/prompt-suggestions.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 39fbff28b8557144 -->
<!--
@component
A named group; by default a PromptSuggestion for each item.
-->
<script lang="ts">
import { type CollectionItem } from "@weiui/core";
import { createPromptSuggestionsController, type PromptSuggestionAction } from "@weiui/core/ai";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { PromptInputContext } from "../PromptInput/context.ts";
import { PromptSuggestionsContext } from "./context.ts";
import PromptSuggestion from "./PromptSuggestion.svelte";
import { type PromptSuggestionsProps } from "./types.ts";

let {
  id,
  items,
  action = "fill",
  label,
  onSelect,
  children,
  class: className,
  ...rest
}: PromptSuggestionsProps = $props();
const env = useWeiUI();
const generatedId = $props.id();
const promptInputContext = PromptInputContext.optional();
const binding = bindController(() =>
  createPromptSuggestionsController({
    id: id ?? generatedId,
    items: () => items,
    action: () => action,
    label: () => label,
    onSelect:
      onSelect !== undefined
        ? (item: CollectionItem, action: PromptSuggestionAction) => onSelect?.(item, action)
        : undefined,
    prompt: () => promptInputContext?.controller,
    strings: () => env.strings("ai"),
    locale: () => env.locale(),
    announcer: env.announcer(),
    reducedMotion: () => env.reducedMotion(),
  }),
);
PromptSuggestionsContext.set(binding);
</script>

<div {...partProps(binding.controller.getRootProps(), rest)} class={[className]}>
  {#if children}
    {@render children()}
  {:else}
    {#each binding.controller.getItems() as entry, at (entry?.value)}
      <PromptSuggestion index={at} />
    {/each}
  {/if}
</div>
