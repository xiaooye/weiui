<script lang="ts">
import { createTooltipController } from "@weiui/core";
import { bindController } from "../../binding.svelte.ts";
import { tooltipContext } from "./context.ts";
import type { TooltipProps } from "./types.ts";

let {
  id,
  openDelay = 0,
  closeDelay = 0,
  onOpenChange,
  group,
  class: className,
  children,
  ...rest
}: TooltipProps = $props();

const uid = $props.id();
const tooltip = bindController(() =>
  createTooltipController({
    id: id ?? `tooltip-${uid}`,
    openDelay: () => openDelay,
    closeDelay: () => closeDelay,
    onOpenChange: (next) => onOpenChange?.(next),
    group,
  }),
);
tooltipContext.set(tooltip);

// A delay still running when the tooltip goes away would open or close nothing anyone sees.
$effect(() => () => tooltip.controller.cancelPending());

// While it shows, every key pressed on the page is reported: Escape hides it wherever focus is.
$effect(() => {
  if (!tooltip.state.open) return;
  const pressed = (event: KeyboardEvent) => tooltip.controller.documentKeyDown(event);
  window.addEventListener("keydown", pressed);
  return () => window.removeEventListener("keydown", pressed);
});

// The root positions the content: `@weiui/css` places it above the trigger, from here.
const root = $derived(tooltip.part((c) => c.getRootProps(), rest));
</script>

<span {...root} class={["wui-tooltip", className]}>{@render children?.()}</span>
