<!-- Generated from packages/core/src/blueprint/components/stepper.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 3db5bf2d639702ce -->
<!--
@component
One step: its indicator (its number, a check once completed), its label.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { StepContext, StepperItems } from "./context.ts";
import { type StepProps } from "./types.ts";

let {
  index,
  label,
  description,
  error = false,
  errorIcon,
  completedIcon,
  icon,
  children,
  class: className,
  ...rest
}: StepProps = $props();
const root = StepContext.get("Step");
const item = StepperItems.get("Step").register(() => ({}), "Step");
</script>

<div
  {...partProps(root.controller.getStepProps(index ?? item.index, error), rest)}
  class={["wui-step", className]}
  {@attach item.attach}
>
  <div class="wui-step__indicator">
    {#if error}
      {#if errorIcon}
        {@render errorIcon()}
      {:else}
        !
      {/if}
    {:else}
      {#if root.controller.getStepState(index ?? item.index, error)?.completed}
        {#if completedIcon}
          {@render completedIcon()}
        {:else}
          ✓
        {/if}
      {:else}
        {#if icon}
          {@render icon()}
        {:else}
          {(index ?? item.index) + 1}
        {/if}
      {/if}
    {/if}
  </div><div>
    <div class="wui-step__label">
      {#if typeof label === "function"}
        {@render label()}
      {:else}
        {(typeof label === "function" ? undefined : label)}
      {/if}
    </div>{#if (typeof description === "function" ? undefined : description) || typeof description === "function"}
      <div class="wui-step__description">
        {#if typeof description === "function"}
          {@render description()}
        {:else}
          {(typeof description === "function" ? undefined : description)}
        {/if}
      </div>
    {/if}
  </div>{@render children?.()}
</div>
