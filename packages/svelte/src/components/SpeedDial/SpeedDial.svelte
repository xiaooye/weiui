<!-- Generated from packages/core/src/blueprint/components/speed-dial.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 66426cf9830baa76 -->
<!--
@component
The dial: its trigger, then its menu of the actions in its default slot.
-->
<script lang="ts">
import { createSpeedDialController } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, ownerModel, partProps, share } from "../../binding/core.svelte.ts";
import { useOutsidePress } from "../../binding/page.svelte.ts";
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
  onInteractOutside,
  onOpenChange,
  icon,
  children,
  class: className,
  ...rest
}: SpeedDialProps = $props();
const env = useConfig();
const generatedId = $props.id();
let triggerElement: HTMLElement | null = $state(null);
let rootElement: HTMLElement | null = $state(null);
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
      locale: () => env().locale,
      strings: () => env().strings?.speedDial,
    }),
  (controller) => controller.cancelPending(),
);
SpeedDialContext.set(
  share(binding, {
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
useOutsidePress(
  () => [rootElement],
  binding.controller,
  () => binding.controller.isOpen(),
  () => onInteractOutside,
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
