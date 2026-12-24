<!-- Generated from packages/core/src/blueprint/components/date-picker.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 8c7c1adbc8a6f1cf -->
<!--
@component
The popup, which the date picker renders itself while open: its presets, then the calendar.
-->
<script lang="ts">
import { showOverlay } from "@weiui/core";
import { partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useOutsidePress, useOverlayLayer } from "../../binding/page.svelte.ts";
import Calendar from "../Calendar/Calendar.svelte";
import { DatePickerContext } from "./context.ts";
import { type DatePickerContentProps } from "./types.ts";

let { children, class: className, ...rest }: DatePickerContentProps = $props();
const root = DatePickerContext.get("DatePickerContent");
let contentElement: HTMLElement | null = $state(null);
useOutsidePress(
  () => [contentElement, root.controlElement],
  root.controller,
  () => root.controller.isOpen(),
  () => root.onInteractOutside,
);
useOverlayLayer(
  () => root.controller.isOpen(),
  () => contentElement,
  () => ({
    anchor: root.variant === "input" ? root.inputWrapperElement : root.triggerElement,
    offset: 4,
    onDismiss: () => root.controller.close(),
  }),
  showOverlay,
);
</script>

<div
  {...partProps(root.controller.getContentProps(), rest)}
  bind:this={contentElement}
  class={["wui-date-picker__dropdown", className]}
  {@attach diagnosed({"overlay":["DatePicker"]})}
>
  {@render children?.()}{#if !((root.presets ?? []).length === 0)}
    <div {...partProps(root.controller.getPresetsProps())} class="wui-date-picker__presets">
      {#each root.presets ?? [] as preset (preset?.label)}
        <button
          {...partProps(root.controller.getPresetProps(preset?.value))}
          class="wui-date-picker__preset"
        >
          {preset?.label}
        </button>
      {/each}
    </div>
  {/if}<Calendar value={root.controller.getValue()} range={root.controller.getRange()} mode={root.mode} locale={root.locale} autoFocus={!(root.variant === "input")} min={root.min} max={root.max} isDateDisabled={root.isDateDisabled} firstDayOfWeek={root.firstDayOfWeek} monthChoice={root.monthChoice} onValueChange={root.controller.choose} onRangeChange={root.controller.chooseRange} />
</div>
