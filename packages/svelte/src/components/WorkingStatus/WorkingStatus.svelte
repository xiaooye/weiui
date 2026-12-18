<!-- Generated from packages/core/src/blueprint/components/ai/working-status.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated b85864fdc8a722a5 -->
<script lang="ts">
import { createWorkingStatusController } from "@weiui/core/ai";
import { useConfig, useReducedMotion } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { useSync, whileActive } from "../../binding/page.svelte.ts";
import { WorkingStatusContext } from "./context.ts";
import { type WorkingStatusProps } from "./types.ts";

let {
  label,
  active = true,
  startedAt,
  showElapsed = false,
  remindEvery = 10000,
  minLabelInterval = 2000,
  class: className,
  ...rest
}: WorkingStatusProps = $props();
const env = useConfig();
const envReducedMotion = useReducedMotion();
const binding = bindController(() =>
  createWorkingStatusController({
    label: () => label,
    active: () => active,
    startedAt: () => startedAt,
    showElapsed: () => showElapsed,
    remindEvery: () => remindEvery,
    minLabelInterval: minLabelInterval,
    strings: () => env().strings?.ai,
    locale: () => env().locale,
    announcer: env().announcer,
    reducedMotion: () => envReducedMotion(),
  }),
);
WorkingStatusContext.set(binding);
useSync(
  () => label,
  (value) => binding.controller.syncLabel(value),
);
whileActive(
  () => active,
  () => {
    binding.controller.start();
    return () => binding.controller.stop();
  },
);
</script>

<div {...partProps(binding.controller.getRootProps(), rest)} class={[className]}>
  <span {...partProps(binding.controller.getIndicatorProps())}></span><span {...partProps(binding.controller.getStatusProps())}>
    {binding.controller.isActive() ? binding.state.label : ""}
  </span>{#if !(binding.controller.getElapsedText() === "")}
    <span {...partProps(binding.controller.getElapsedProps())}>
      {binding.controller.getElapsedText()}
    </span>
  {/if}
</div>
