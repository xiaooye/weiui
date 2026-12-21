<!-- Generated from packages/core/src/blueprint/components/progress-bar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated bdae6d9eb491eeac -->
<!--
@component
How far along a task is, or that it is under way.
-->
<script lang="ts">
import { progressBarStrings as progressBarDefaults, semanticPart } from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { type ProgressBarProps } from "./types.ts";

let {
  value = 0,
  max = 100,
  size = "md",
  color = "primary",
  indeterminate = false,
  label,
  showLabel = false,
  class: className,
  ...rest
}: ProgressBarProps = $props();
const env = useConfig();
</script>

<div
  role="progressbar"
  {...semanticPart("progress-bar", "root")}
  {...rest}
  aria-valuenow={indeterminate ? undefined : value}
  aria-valuemin={0}
  aria-valuemax={max}
  aria-label={label ?? stringsOf(env, "progressBar", progressBarDefaults)?.label}
  class={[
    "wui-progress",
    !(size === "md") && size !== undefined && `wui-progress--${size}`,
    !(color === "primary") && color !== undefined && `wui-progress--${color}`,
    indeterminate && "wui-progress--indeterminate",
    (showLabel && (!indeterminate)) && "wui-progress--with-label",
    className,
  ]}
>
  <div
    class="wui-progress__bar"
    style:inline-size={indeterminate ? undefined : (Math.min(100, Math.max(0, (value / max) * 100))) === undefined ? undefined : `${Math.min(100, Math.max(0, (value / max) * 100))}%`}
  ></div>{#if showLabel && (!indeterminate)}
    <span aria-hidden="true" class="wui-progress__label">
      {(Math.round((Math.min(100, Math.max(0, (value / max) * 100))))) === undefined ? undefined : `${Math.round((Math.min(100, Math.max(0, (value / max) * 100))))}%`}
    </span>
  {/if}
</div>
