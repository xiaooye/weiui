<!-- Generated from packages/core/src/blueprint/components/ai/usage-meter.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated e1ec0f0434c7a1ec -->
<script lang="ts">
import { createUsageMeterController } from "@weiui/core/ai";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { useSync } from "../../binding/page.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { UsageMeterContext } from "./context.ts";
import { type UsageMeterProps } from "./types.ts";

let {
  id,
  used,
  max,
  label,
  thresholds,
  valueText,
  compact = true,
  class: className,
  ...rest
}: UsageMeterProps = $props();
const env = useWeiUI();
const generatedId = $props.id();
const binding = bindController(() =>
  createUsageMeterController({
    id: id ?? generatedId,
    used: () => used,
    max: () => max,
    label: () => label,
    thresholds: () => thresholds,
    valueText: () => valueText,
    compact: () => compact,
    strings: () => env.strings("ai"),
    locale: () => env.locale(),
    announcer: env.announcer(),
    reducedMotion: () => env.reducedMotion(),
  }),
);
UsageMeterContext.set(binding);
useSync(
  () => [used, max] as const,
  (value) => binding.controller.syncUsage(...value),
);
</script>

<div {...partProps(binding.controller.getRootProps(), rest)} class={[className]}>
  <span {...partProps(binding.controller.getLabelProps())}>
    {binding.controller.getLabel()}
  </span><span {...partProps(binding.controller.getTrackProps())}>
    <span {...partProps(binding.controller.getBarProps())}></span>
  </span><span {...partProps(binding.controller.getValueProps())}>
    {binding.controller.getValueText()}
  </span>{#if !binding.controller.getLevelProps()?.attributes?.hidden}
    <span {...partProps(binding.controller.getLevelProps())}>
      {binding.controller.getLevelText()}
    </span>
  {/if}
</div>
