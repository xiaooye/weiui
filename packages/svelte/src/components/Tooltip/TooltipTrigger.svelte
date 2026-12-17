<script lang="ts">
import { tooltipContext } from "./context.ts";
import type { TooltipTriggerProps } from "./types.ts";

let {
  child,
  "aria-describedby": describedBy,
  class: className,
  children,
  ...rest
}: TooltipTriggerProps = $props();

const tooltip = tooltipContext.get("TooltipTrigger");
// The trigger's own describing IDs are kept: Core adds the tooltip's to them while it shows.
const props = $derived(
  tooltip.part((c) => c.getTriggerProps({ describedBy: describedBy ?? undefined }), {
    type: "button",
    ...rest,
    class: ["wui-tooltip__trigger", className],
  }),
);
</script>

{#if child}
  {@render child({ props })}
{:else}
  <button {...props}>{@render children?.()}</button>
{/if}
