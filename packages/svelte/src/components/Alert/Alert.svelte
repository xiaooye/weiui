<!-- Generated from packages/core/src/blueprint/components/alert.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated d3ea4b614553e186 -->
<script lang="ts">
import { createAlertController } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import { AlertContext } from "./context.ts";
import { type AlertProps } from "./types.ts";

let {
  color = "info",
  dismissible = false,
  onDismiss,
  icon,
  children,
  action,
  class: className,
  ...rest
}: AlertProps = $props();
const env = useConfig();
const binding = bindController(() =>
  createAlertController({
    color: () => color,
    onDismiss: () => onDismiss?.(),
    strings: () => env().strings?.alert,
  }),
);
AlertContext.set(binding);
</script>

{#if !binding.controller.isDismissed()}
  <div
    {...partProps(binding.controller.getRootProps(), rest)}
    class={["wui-alert", color !== undefined && `wui-alert--${color}`, className]}
  >
    {#if !false}
      <span {...partProps(binding.controller.getIconProps())} class="wui-alert__icon">
        {#if icon}
          {@render icon()}
        {:else}
          {(color === "success") ? "✓" : ((color === "warning") ? "⚠" : ((color === "destructive") ? "✕" : "ℹ"))}
        {/if}
      </span>
    {/if}<div {...partProps(binding.controller.getBodyProps())} class="wui-alert__body">
      {@render children?.()}
    </div>{#if action !== undefined}
      <div {...partProps(binding.controller.getActionProps())} class="wui-alert__action">
        {@render action?.()}
      </div>
    {/if}{#if dismissible}
      <button {...partProps(binding.controller.getCloseProps())} class="wui-alert__close">
        <Glyph name="close" />
      </button>
    {/if}
  </div>
{/if}
