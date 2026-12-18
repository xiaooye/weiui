<!-- Generated from packages/core/src/blueprint/components/speed-dial.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated feb20a82691dee01 -->
<!--
@component
The dial: its trigger, then its menu of the actions in its default slot.
-->
<script lang="ts">
import { createSpeedDialController } from "@weiui/core";
import { bindController, ownerModel, partProps, share } from "../../binding/core.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { SpeedDialContext } from "./context.ts";
import SpeedDialMenu from "./SpeedDialMenu.svelte";
import { type SpeedDialProps } from "./types.ts";

let {
  id,
  open = $bindable(),
  defaultOpen = false,
  label,
  direction = "up",
  trigger = "click",
  closeDelay = 200,
  onOpenChange,
  icon,
  children,
  class: className,
  ...rest
}: SpeedDialProps = $props();
const env = useWeiUI();
const generatedId = $props.id();
let rootElement: HTMLElement | null = $state(null);
let triggerElement: HTMLElement | null = $state(null);
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
);
const binding = bindController(
  () =>
    createSpeedDialController({
      id: id ?? generatedId,
      open: () => openModel.current,
      defaultOpen: defaultOpen,
      onOpenChange: (next) => {
        const value = next;
        openModel.set(value);
        onOpenChange?.(value);
      },
      label: () => label,
      direction: () => direction,
      trigger: () => trigger,
      closeDelay: () => closeDelay,
      locale: () => env.locale(),
      strings: () => env.strings("speedDial"),
    }),
  (controller) => controller.cancelPending(),
);
SpeedDialContext.set(
  share(binding, {
    get rootElement() {
      return rootElement;
    },
    set rootElement(element: HTMLElement | null) {
      rootElement = element;
    },
    get triggerElement() {
      return triggerElement;
    },
    set triggerElement(element: HTMLElement | null) {
      triggerElement = element;
    },
    get direction() {
      return direction;
    },
  }),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={rootElement}
  class={[
    "wui-speed-dial",
    direction !== undefined && `wui-speed-dial--${direction}`,
    className,
  ]}
>
  <button
    {...partProps(binding.controller.getTriggerProps())}
    bind:this={triggerElement}
    class="wui-speed-dial__trigger"
  >
    {#if icon}
      {@render icon()}
    {:else}
      +
    {/if}
  </button><SpeedDialMenu>
    {@render children?.()}
  </SpeedDialMenu>
</div>
