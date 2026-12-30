<!-- Generated from packages/core/src/blueprint/components/tooltip.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 70a91f5f7594b41f -->
<script lang="ts">
import { afterExit, showOverlay } from "@weiui/core";
import { attachment, partProps } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import {
  onRise,
  portal,
  useOverlayLayer,
  useTopLayer,
  whileOn,
} from "../../binding/page.svelte.ts";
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
let localOpened = $state(root.controller.isOpen());
// Where the browser has no top layer, the open content moves to the end of the page.
const topLayer = useTopLayer(() => false);
const target = $derived(inline || topLayer.current ? undefined : to);
useOverlayLayer(
  () => topLayer.known && root.controller.isOpen(),
  () => contentElement,
  () => ({ anchored: true, side: root.side, align: root.align, offset: root.offset }),
  showOverlay,
);
onRise(
  () => root.controller.isOpen(),
  () => {
    localOpened = true;
  },
);
whileOn(
  () => localOpened && !root.controller.isOpen(),
  () =>
    afterExit(contentElement, () => {
      localOpened = false;
    }),
);
</script>

{#if (root.controller.isOpen() || localOpened) && child}
  {@render child({ props: { ...partProps(root.controller.getContentProps(), rest), ...attachment((element) => {
contentElement = element as HTMLElement;
return () => {
contentElement = null;
};
}), class: ["wui-tooltip__content", className] } })}
{/if}{#if (root.controller.isOpen() || localOpened) && !child}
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
