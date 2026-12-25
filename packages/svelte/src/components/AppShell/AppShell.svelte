<!-- Generated from packages/core/src/blueprint/components/app-shell.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f3ccf9eecbb358ec -->
<!--
@component
Fills the window, and stands its parts in it by its size, from a phone to a wide screen. The page itself does not scroll: its content does.
-->
<script lang="ts">
import { createAppShellController } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { useSync, whileOn } from "../../binding/page.svelte.ts";
import { AppShellContext } from "./context.ts";
import { type AppShellProps } from "./types.ts";

let {
  id,
  solo = false,
  breakpoints,
  widthSteps,
  hysteresis = 24,
  hideOnScroll,
  keyboard = "cover",
  skipLabel,
  onLayoutChange,
  children,
  class: className,
  ...rest
}: AppShellProps = $props();
const env = useConfig();
const generatedId = $props.id();
let elementElement: HTMLElement | null = $state(null);
const binding = bindController(() =>
  createAppShellController({
    id: id ?? generatedId,
    solo: () => solo,
    breakpoints: () => breakpoints,
    widthSteps: () => widthSteps,
    hysteresis: () => hysteresis,
    hideOnScroll: () => hideOnScroll,
    keyboard: () => keyboard,
    skipLabel: () => skipLabel,
    get onLayoutChange() {
      return onLayoutChange;
    },
    locale: () => env().locale,
    strings: () => env().strings?.appShell,
  }),
);
AppShellContext.set(binding);
whileOn(
  () => true,
  () => binding.controller.connect(elementElement),
);
useSync(
  () => binding.controller.getRules(),
  () => binding.controller.refresh(),
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={elementElement}
  class={["wui-app-shell", className]}
>
  <a {...partProps(binding.controller.getSkipProps())} class="wui-app-shell__skip">
    {binding.controller.getSkipLabel()}
  </a>{@render children?.()}
</div>
