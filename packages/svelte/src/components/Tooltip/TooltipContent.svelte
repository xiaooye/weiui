<!-- Generated from packages/core/src/blueprint/components/tooltip.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 2e9db0dc793d9d09 -->
<script lang="ts">
import { showOverlay } from "@weiui/core";
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { portal, useOverlayLayer, useTopLayer } from "../../binding/page.svelte.ts";
import { TooltipContext } from "./context.ts";
import { type TooltipContentProps } from "./types.ts";

let {
  to = "body",
  inline = false,
  children,
  child,
  class: className,
  ...rest
}: TooltipContentProps = $props();
const root = TooltipContext.get("TooltipContent");
let contentElement: HTMLElement | null = $state(null);
// Where the browser has no top layer, the open content moves to the end of the page.
const topLayer = useTopLayer(() => false);
const target = $derived(inline || topLayer.current ? undefined : to);
useOverlayLayer(
  () => topLayer.known && root.controller.isOpen(),
  () => contentElement,
  () => ({ anchored: true, side: root.side, align: root.align, offset: root.offset }),
  showOverlay,
);
</script>

{#if root.controller.isOpen() && child}
  {@render child({ props: { ...partProps(root.controller.getContentProps(), rest), ...attachment((element) => {
contentElement = element as HTMLElement;
return () => {
contentElement = null;
};
}), class: ["wui-tooltip__content", className] } })}
{/if}{#if root.controller.isOpen() && !child}
  <span
    {...partProps(root.controller.getContentProps(), rest)}
    bind:this={contentElement}
    class={["wui-tooltip__content", className]}
    {@attach portal(target)}
    {@attach diagnosed({"overlay":["Tooltip"]})}
  >
    {@render children?.()}
  </span>
{/if}
