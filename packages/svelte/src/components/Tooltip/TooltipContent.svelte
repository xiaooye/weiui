<script lang="ts">
import { showLayer } from "../../dom.ts";
import { tooltipContext } from "./context.ts";
import type { TooltipContentProps } from "./types.ts";

let { class: className, children, ...rest }: TooltipContentProps = $props();

const tooltip = tooltipContext.get("TooltipContent");
const content = $derived(tooltip.part((c) => c.getContentProps(), rest));

let element: HTMLDivElement | undefined = $state();

// In the top layer, anchored above its trigger, where the browser can; measured where it cannot.
$effect(() => {
  if (!tooltip.state.open || !element) return;
  return showLayer(element, { anchored: true, side: "top", align: "center" });
});
</script>

{#if tooltip.state.open}
  <div bind:this={element} {...content} class={["wui-tooltip__content", className]}>
    {@render children?.()}
  </div>
{/if}
