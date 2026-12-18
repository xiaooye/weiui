<!-- Generated from packages/core/src/blueprint/components/ai/reasoning.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated d9d366565c90d647 -->
<script lang="ts">
import { createReasoningController } from "@weiui/core/ai";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { whileActive } from "../../binding/page.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { ReasoningContext } from "./context.ts";
import { type ReasoningProps } from "./types.ts";

let {
  id,
  streaming = false,
  startedAt,
  duration,
  redacted = false,
  open = $bindable(),
  defaultOpen = false,
  onOpenChange,
  children,
  child,
  class: className,
  ...rest
}: ReasoningProps = $props();
const env = useWeiUI();
const generatedId = $props.id();
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
);
const binding = bindController(() =>
  createReasoningController({
    id: id ?? generatedId,
    streaming: () => streaming,
    startedAt: () => startedAt,
    duration: () => duration,
    redacted: () => redacted,
    open: () => openModel.current,
    defaultOpen: defaultOpen,
    onOpenChange: (next) => {
      const value = next;
      openModel.set(value);
      onOpenChange?.(value);
    },
    closedContent: "unmounted",
    strings: () => env.strings("ai"),
    locale: () => env.locale(),
    announcer: env.announcer(),
    reducedMotion: () => env.reducedMotion(),
  }),
);
ReasoningContext.set(binding);
whileActive(
  () => streaming,
  () => {
    binding.controller.start();
    return () => binding.controller.stop();
  },
);
</script>

{#if child}
  {@render child({ props: { ...partProps(binding.controller.getRootProps(), rest), class: [className] } })}
{:else}
  <div {...partProps(binding.controller.getRootProps(), rest)} class={[className]}>
    {@render children?.()}
  </div>
{/if}
