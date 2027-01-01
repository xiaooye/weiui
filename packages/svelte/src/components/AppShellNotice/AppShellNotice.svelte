<!-- Generated from packages/core/src/blueprint/components/app-shell-notice.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 5b7746e82357f33d -->
<!--
@component
One line at the edge of the dock, in the middle of the content, or of the pane open over it. Keep it on the page, closed, and open it with its words: it keeps no time of its own.
-->
<script lang="ts">
import { createAppShellNoticeController, toastPlace } from "@weiui/core";
import { bindController, partProps } from "../../binding/core.svelte.ts";
import { afterRender, portal, useSync } from "../../binding/page.svelte.ts";
import { AppShellContext } from "../AppShell/context.ts";
import { AppShellNoticeContext } from "./context.ts";
import { type AppShellNoticeProps } from "./types.ts";

let {
  open = false,
  label,
  action,
  urgent = false,
  above,
  onAction,
  onHold,
  class: className,
  ...rest
}: AppShellNoticeProps = $props();
const appShellContext = AppShellContext.optional();
let elementElement: HTMLElement | null = $state(null);
let wordsElement: HTMLElement | null = $state(null);
const binding = bindController(
  () =>
    createAppShellNoticeController({
      open: () => open,
      label: () => label,
      action: () => action,
      urgent: () => urgent,
      above: () => above,
      onAction: () => onAction?.(),
      onHold: (held: boolean) => onHold?.(held),
    }),
  (controller) => controller.release(),
);
AppShellNoticeContext.set(binding);
useSync(
  () => [open, label, action, urgent, above],
  () => binding.controller.update(elementElement, wordsElement, appShellContext?.controller),
);
afterRender(
  () => elementElement,
  () => {
    binding.controller.update(elementElement, wordsElement, appShellContext?.controller);
  },
);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  bind:this={elementElement}
  class={["wui-app-shell-notice", className]}
  {@attach portal(toastPlace)}
>
  <div {...partProps(binding.controller.getBodyProps())} class="wui-app-shell-notice__body">
    <span {...partProps(binding.controller.getWordsProps())} bind:this={wordsElement}></span>{#if binding.controller.getAction() !== undefined}
      <button
        {...partProps(binding.controller.getActionProps())}
        class="wui-app-shell-notice__action"
      >
        {binding.controller.getAction()}
      </button>
    {/if}
  </div>
</div>
