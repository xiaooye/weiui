<script lang="ts">
import { tooltipContext } from "./context.ts";
import type { TooltipContentProps } from "./types.ts";

let { class: className, children, ...rest }: TooltipContentProps = $props();

const tooltip = tooltipContext.get("TooltipContent");
const content = $derived(tooltip.part((c) => c.getContentProps(), rest));
</script>

{#if tooltip.state.open}
  <div {...content} class={["wui-tooltip__content", className]}>{@render children?.()}</div>
{/if}
