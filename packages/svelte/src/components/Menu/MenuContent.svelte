<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated b13b5ad066641d83 -->
<script lang="ts">
import { showOverlay } from "@weiui/core";
import { Collection } from "../../binding/collection.svelte.ts";
import { attachment, partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import {
  portal,
  tabFrom,
  useFocusFollowsHighlight,
  useFocusMoves,
  useOutsidePress,
  useTopLayer,
} from "../../binding/page.svelte.ts";
import { MenuContentItems, MenuContext } from "./context.ts";
import { type MenuContentProps } from "./types.ts";

let {
  onInteractOutside,
  to = "body",
  inline = false,
  children,
  child,
  class: className,
  ...rest
}: MenuContentProps = $props();
const root = MenuContext.get("MenuContent");
let contentElement: HTMLElement | null = $state(null);
// Where the browser has no top layer, the open content moves to the end of the page.
const topLayer = useTopLayer(() => false);
const target = $derived(inline || topLayer.current ? undefined : to);
const items = new Collection("index", (items) => root.controller.setItems(items));
MenuContentItems.set(items);
useOutsidePress(
  () => [contentElement],
  root.controller,
  () => root.controller.isOpen(),
  () => onInteractOutside,
);
useFocusFollowsHighlight(
  () => topLayer.known && root.controller.isOpen(),
  () => contentElement,
  "menu",
  () => root.state,
);
useFocusMoves({
  open: () => topLayer.known && root.controller.isOpen(),
  content: () => contentElement,
  enter: false,
  back: () => root.triggerElement,
  onlyWhenLost: true,
  layer: () => ({
    anchor: root.triggerElement,
    side: root.side,
    align: root.align,
    offset: root.offset,
    onDismiss: () => root.controller.close(),
  }),
  show: showOverlay,
});
</script>

<!-- Closed, it stays on the page, hidden: its items are known before it opens. -->{#if true && child}
  {@render child({ props: { ...(root.controller.isOpen() ? partProps(root.controller.getContentProps(), withListener(rest, "onkeydown", tabFrom(() => root.triggerElement))) : { hidden: true }), ...attachment((element) => {
contentElement = element as HTMLElement;
return () => {
contentElement = null;
};
}), class: root.controller.isOpen() ? ["wui-menu__content", className] : undefined } })}
{/if}{#if true && !child}
  <div
    {...(root.controller.isOpen() ? partProps(root.controller.getContentProps(), withListener(rest, "onkeydown", tabFrom(() => root.triggerElement))) : { hidden: true })}
    bind:this={contentElement}
    class={root.controller.isOpen() ? ["wui-menu__content", className] : undefined}
    {@attach portal(root.controller.isOpen() ? target : undefined)}
    {@attach diagnosed({"overlay":["Menu"]})}
  >
    {@render children?.()}
  </div>
{/if}
