<!-- Generated from packages/core/src/blueprint/components/sparkline.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 856a4443bd4c7eac -->
<!--
@component
One series over time as a small line, as wide as its room. Name it with `label`: a screen reader hears its first, last and lowest value.
-->
<script lang="ts">
import { createSparklineController } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { SparklineContext } from "./context.ts";
import { type SparklineProps } from "./types.ts";

let {
  values,
  labels,
  shape = "line",
  interactive = false,
  target,
  targetStep = 1,
  targetSnap,
  targetLabel,
  floor,
  bare = false,
  label,
  formatValue,
  height = 48,
  color = "default",
  markLowest = false,
  filled = false,
  onTargetChange,
  class: className,
  ...rest
}: SparklineProps = $props();
const env = useConfig();
const binding = bindController(() =>
  createSparklineController({
    values: () => values,
    labels: () => labels,
    shape: () => shape,
    interactive: () => interactive,
    target: () => target,
    onTargetChange:
      onTargetChange !== undefined ? (target: number) => onTargetChange?.(target) : undefined,
    targetStep: () => targetStep,
    targetSnap: () => targetSnap,
    targetLabel: () => targetLabel,
    floor: () => floor,
    bare: () => bare,
    label: () => label,
    get formatValue() {
      return formatValue;
    },
    locale: () => env().locale,
    strings: () => env().strings?.sparkline,
  }),
);
SparklineContext.set(binding);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  class={[
    "wui-sparkline",
    !(color === "default") && color !== undefined && `wui-sparkline--${color}`,
    filled && "wui-sparkline--filled",
    bare && "wui-sparkline--bare",
    className,
  ]}
  style:--wui-sparkline-height={height}
>
  <div {...partProps(binding.controller.getPlotProps())} class="wui-sparkline__plot">
    {#if !bare}
      {#if markLowest}
        <div {...partProps(binding.controller.getLowestProps())} class="wui-sparkline__lowest"></div>
      {/if}<div {...partProps(binding.controller.getMarkProps())} class="wui-sparkline__mark"></div>
    {/if}
  </div>{#if binding.state.point !== undefined}
    <div {...partProps(binding.controller.getReadoutProps())} class="wui-sparkline__readout">
      <span>
        {binding.controller.getReadout()}
      </span>
    </div>
  {/if}{#if binding.controller.hasTarget()}
    <div {...partProps(binding.controller.getTargetProps())} class="wui-sparkline__target">
      <span class="wui-sparkline__target-label">
        {binding.controller.getTargetText()}
      </span>
    </div>
  {/if}
</div>
