<!-- Generated from packages/core/src/blueprint/components/toast.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated cffb3044e3c6ea76 -->
<script lang="ts">
import { createToastController, toastWords } from "@weiui/core";
import { useConfig, useReducedMotion } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { whileActive, whileOn } from "../../binding/page.svelte.ts";
import { ToasterContext } from "../Toaster/context.ts";
import { ToastContext } from "./context.ts";
import { type ToastProps } from "./types.ts";

let {
  duration = 0,
  variant = "default",
  title,
  description,
  actionLabel,
  index = 0,
  total = 1,
  expanded = false,
  onDismiss,
  onAction,
  class: className,
  ...rest
}: ToastProps = $props();
const env = useConfig();
const envReducedMotion = useReducedMotion();
const toasterContext = ToasterContext.optional();
let elementElement: HTMLElement | null = $state(null);
const binding = bindController(() =>
  createToastController({
    duration: () => duration,
    onDismiss: () => onDismiss?.(),
    urgent: () => variant === "destructive" || variant === "warning",
    reducedMotion: () => envReducedMotion(),
    locale: () => env().locale,
    strings: () => env().strings?.toast,
  }),
);
ToastContext.set(binding);
whileActive(
  () => true,
  () => {
    binding.controller.start();
    return () => binding.controller.stop();
  },
);
whileOn(
  () => !(variant === "destructive" || variant === "warning"),
  () => toasterContext?.controller?.announce(toastWords(elementElement)),
);
</script>

<div
  {...partProps(binding.controller.getRootProps({ index: index, total: total, expanded: expanded }), rest)}
  bind:this={elementElement}
  class={[
    "wui-toast",
    variant !== undefined && `wui-toast--${variant}`,
    className,
  ]}
  {@attach diagnosed({"timing":"Toast"})}
>
  <div {...partProps(binding.controller.getContentProps())} class="wui-toast__content">
    <div {...partProps(binding.controller.getTitleProps())} class="wui-toast__title">
      {#if typeof title === "function"}
        {@render title()}
      {:else}
        {(typeof title === "function" ? undefined : title)}
      {/if}
    </div>{#if ((typeof description === "function" ? undefined : description) !== undefined) || typeof description === "function"}
      <div
        {...partProps(binding.controller.getDescriptionProps())}
        class="wui-toast__description"
      >
        {#if typeof description === "function"}
          {@render description()}
        {:else}
          {(typeof description === "function" ? undefined : description)}
        {/if}
      </div>
    {/if}
  </div>{#if actionLabel !== undefined}
    <button
      {...partProps(binding.controller.getActionProps(() => onAction?.()))}
      class="wui-toast__action"
    >
      {actionLabel}
    </button>
  {/if}<button {...partProps(binding.controller.getCloseProps())} class="wui-toast__close">
    ×
  </button>
</div>
