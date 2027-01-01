<!-- Generated from packages/core/src/blueprint/components/time-picker.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated a32af418d3d77311 -->
<!--
@component
The popup, which the time picker renders itself while open: its two lists.
-->
<script lang="ts">
import { showOverlay } from "@weiui/core";
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useOutsidePress, useOverlayLayer } from "../../binding/page.svelte.ts";
import { TimePickerContext } from "./context.ts";
import { type TimePickerContentProps } from "./types.ts";

let { class: className, ...rest }: TimePickerContentProps = $props();
const root = TimePickerContext.get("TimePickerContent");
let contentElement: HTMLElement | null = $state(null);
useOutsidePress(
  () => [contentElement, root.controlElement],
  root.controller,
  () => root.controller.isOpen(),
);
useOverlayLayer(
  () => root.controller.isOpen(),
  () => contentElement,
  () => ({ anchor: root.controlElement, offset: 4, onDismiss: () => root.controller.close() }),
  showOverlay,
);
</script>

<div
  {...partProps(root.controller.getContentProps(), rest)}
  bind:this={contentElement}
  class={["wui-time-picker__content", className]}
  {@attach diagnosed({"overlay":["TimePicker"]})}
>
  <div {...partProps(root.controller.getListProps("hour"))} class="wui-time-picker__list">
    {#each root.controller.getChoices("hour") as choice (choice?.value)}
      <button
        {...partProps(root.controller.getOptionProps(choice))}
        class="wui-time-picker__option"
      >
        {choice?.label}
      </button>
    {/each}
  </div><div {...partProps(root.controller.getListProps("minute"))} class="wui-time-picker__list">
    {#each root.controller.getChoices("minute") as choice (choice?.value)}
      <button
        {...partProps(root.controller.getOptionProps(choice))}
        class="wui-time-picker__option"
      >
        {choice?.label}
      </button>
    {/each}
  </div>
</div>
