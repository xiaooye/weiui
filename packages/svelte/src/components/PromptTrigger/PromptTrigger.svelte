<!-- Generated from packages/core/src/blueprint/components/ai/prompt-trigger.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 80d511e15eb343ae -->
<!--
@component
Place it around a PromptInput, with a PromptTriggerPopup inside the prompt. It renders no element of its own. `onSelect` may answer `false` to write nothing (a command that runs at once).
-->
<script lang="ts">
import { createPromptTriggerController } from "@weiui/core/ai";
import { useConfig, useReducedMotion } from "../../binding/config.svelte.ts";
import { bindController } from "../../binding/core.svelte.ts";
import { useSync } from "../../binding/page.svelte.ts";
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
const env = useConfig();
const envReducedMotion = useReducedMotion();
const generatedId = $props.id();
const binding = bindController(() =>
  createPromptTriggerController({
    id: id ?? generatedId,
    triggers: () => triggers,
    onQueryChange:
      onQueryChange !== undefined
        ? (kind: string, query: string) => onQueryChange?.(kind, query)
        : undefined,
    get onSelect() {
      return onSelect;
    },
    loop: () => loop,
    closedContent: "unmounted",
    get measureCaret() {
      return measureCaret;
    },
    strings: () => env().strings?.ai,
    locale: () => env().locale,
    announcer: env().announcer,
    reducedMotion: () => envReducedMotion(),
  }),
);
PromptTriggerContext.set(binding);
useSync(
  () => triggers,
  () => binding.controller.syncResults(),
);
</script>

{@render children?.()}
