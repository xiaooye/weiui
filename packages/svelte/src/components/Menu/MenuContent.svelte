<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated f1f0917cb72bea3e -->
<script lang="ts">
import { afterExit, showOverlay } from "@weiui/core";
import { Collection } from "../../binding/collection.svelte.ts";
import { attachment, partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import {
  onRise,
  portal,
  tabFrom,
  useFocusFollowsHighlight,
  useFocusMoves,
  useOutsidePress,
  useTopLayer,
  whileOn,
} from "../../binding/page.svelte.ts";
import { MenuContentItems, MenuContext } from "./context.ts";
import { type MenuContentProps } from "./types.ts";

let {
  narrow = "popover",
  title,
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
let sheetElement: HTMLElement | null = $state(null);
let localOpened = $state(root.controller.isOpen());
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
useFocusMoves({
  open: () => topLayer.known && root.controller.isOpen(),
  content: () => contentElement,
  enter: false,
  back: () => (root.controller.openedFromContext() ? undefined : root.triggerElement),
  onlyWhenLost: true,
  layer: () => ({
    anchor: root.controller.openedFromContext() ? root.contextTriggerElement : root.triggerElement,
    side: root.side,
    align: root.align,
    offset: root.offset,
    onDismiss: () => root.controller.close(),
  }),
  show: showOverlay,
});
useFocusFollowsHighlight(
  () => topLayer.known && root.controller.isOpen(),
  () => contentElement,
  "menu",
  () => root.state,
);
onRise(
  () => root.controller.isOpen(),
  () => {
    localOpened = true;
  },
);
whileOn(
  () => localOpened && !root.controller.isOpen() && !(narrow === "sheet"),
  () =>
    afterExit(contentElement, () => {
      localOpened = false;
    }),
);
whileOn(
  () => root.controller.isOpen() && narrow === "sheet",
  () => root.controller.holdSheet(sheetElement),
);
</script>

<!-- Closed, it stays on the page, hidden: its items are known before it opens. -->{#if true && child}
  {@render child({ props: { ...((root.controller.isOpen() || localOpened) ? partProps(root.controller.getContentProps({ titled: title !== undefined }), withListener({ ...rest, "data-narrow": (narrow === "sheet") ? "sheet" : undefined }, "onkeydown", tabFrom(() => root.controller.openedFromContext() ? undefined : root.triggerElement))) : { hidden: true }), ...attachment((element) => {
contentElement = element as HTMLElement;
return () => {
contentElement = null;
};
}), class: (root.controller.isOpen() || localOpened) ? ["wui-menu__content", className] : undefined } })}
{/if}{#if true && !child}
  <div
    {...((root.controller.isOpen() || localOpened) ? partProps(root.controller.getContentProps({ titled: title !== undefined }), withListener({ ...rest, "data-narrow": (narrow === "sheet") ? "sheet" : undefined }, "onkeydown", tabFrom(() => root.controller.openedFromContext() ? undefined : root.triggerElement))) : { hidden: true })}
    bind:this={contentElement}
    class={(root.controller.isOpen() || localOpened) ? ["wui-menu__content", className] : undefined}
    {@attach portal((root.controller.isOpen() || localOpened) ? target : undefined)}
    {@attach diagnosed({"overlay":["Menu"]})}
  >
    {#if narrow === "sheet"}
      <div
        {...partProps(root.controller.getSheetProps())}
        bind:this={sheetElement}
        class="wui-menu__sheet"
      >
        <span aria-hidden="true" class="wui-menu__grip"></span>{#if title !== undefined}
          <div {...partProps(root.controller.getTitleProps())} class="wui-menu__title">
            {title}
          </div>
        {/if}{@render children?.()}
      </div>
    {:else}
      {#if title !== undefined}
        <div {...partProps(root.controller.getTitleProps())} class="wui-menu__title">
          {title}
        </div>
      {/if}{@render children?.()}
    {/if}
  </div>
{/if}
