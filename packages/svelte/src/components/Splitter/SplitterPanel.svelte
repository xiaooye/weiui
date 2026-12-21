<!-- Generated from packages/core/src/blueprint/components/splitter.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 32ce4accb0d80df3 -->
<!--
@component
A panel of the splitter, and the separator after it (unless it is the last), which resizes it.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { SplitterContext, SplitterItems } from "./context.ts";
import { type SplitterPanelProps } from "./types.ts";

let {
  minSize = 10,
  maxSize = 90,
  defaultSize,
  collapsible = false,
  collapsedSize = 0,
  label,
  children,
  class: className,
  style,
  ...rest
}: SplitterPanelProps = $props();
const root = SplitterContext.get("SplitterPanel");
let panelElement: HTMLElement | null = $state(null);
const item = SplitterItems.get("SplitterPanel").register(() => ({
  minSize,
  maxSize,
  defaultSize,
  collapsible,
  collapsedSize,
  label,
}));
</script>

<div
  {...partProps(root.controller.getPanelProps(item.index), { ...rest, style })}
  bind:this={panelElement}
  class={["wui-splitter__panel", className]}
  {@attach item.attach}
>
  {@render children?.()}
</div>{#if item.index < (root.controller.getSizes()?.length - 1)}
  <div
    {...partProps(root.controller.getHandleProps(item.index), { style })}
    class={["wui-splitter__handle", className]}
    {@attach item.attach}
  >
    <div class="wui-splitter__handle-dot"></div>
  </div>
{/if}
