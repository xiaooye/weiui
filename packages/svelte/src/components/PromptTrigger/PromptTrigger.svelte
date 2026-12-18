<!-- Generated from packages/core/src/blueprint/components/ai/prompt-trigger.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f07ea3bb1100ac02 -->
<!--
@component
Place it around a PromptInput, with a PromptTriggerPopup inside the prompt. It renders no element of its own. `onSelect` may answer `false` to write nothing (a command that runs at once).
-->
<script lang="ts">
import { createPromptTriggerController } from "@weiui/core/ai";
import { bindController } from "../../binding/core.svelte.ts";
import { useSync } from "../../binding/page.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { PromptTriggerContext } from "./context.ts";
import { type PromptTriggerProps } from "./types.ts";

let {
  id,
  triggers,
  onSelect,
  loop = true,
  measureCaret,
  onQueryChange,
  children,
}: PromptTriggerProps = $props();
const env = useWeiUI();
const generatedId = $props.id();
const binding = bindController(() =>
  createPromptTriggerController({
    id: id ?? generatedId,
    triggers: () => triggers,
    onQueryChange:
      onQueryChange !== undefined
        ? (kind: string, query: string) => onQueryChange?.(kind, query)
        : undefined,
    onSelect: onSelect,
    loop: () => loop,
    closedContent: "unmounted",
    measureCaret: measureCaret,
    strings: () => env.strings("ai"),
    locale: () => env.locale(),
    announcer: env.announcer(),
    reducedMotion: () => env.reducedMotion(),
  }),
);
PromptTriggerContext.set(binding);
useSync(
  () => triggers,
  () => binding.controller.syncResults(),
);
</script>

{@render children?.()}
