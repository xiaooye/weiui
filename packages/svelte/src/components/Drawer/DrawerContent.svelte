<!-- Generated from packages/core/src/blueprint/components/drawer.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 461c56edcd87ab43 -->
<!--
@component
The drawer itself: name it with its `title`, or with `aria-label` or `aria-labelledby`. Its `back` event is that of the button at the start of its bar, which is there where someone listens: for a drawer that shows a next step in place of what it held.
-->
<script lang="ts">
import { afterExit, drawerStrings as drawerDefaults, showOverlay, trapFocus } from "@weiui/core";
import { stringsOf, useConfig } from "../../binding/config.svelte.ts";
import { addStyle, attachment, partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import Glyph from "../../binding/Glyph.svelte";
import {
  allowsEscape,
  askOnEscape,
  onRise,
  portal,
  useFocusMoves,
  useOutsidePress,
  useSync,
  useTopLayer,
  whileOn,
} from "../../binding/page.svelte.ts";
import { DrawerContext } from "./context.ts";
import { type DrawerContentProps } from "./types.ts";

let {
  title,
  titleLines,
  discard = false,
  step,
  onInteractOutside,
  onEscapeKeyDown,
  size: explicitSize,
  to = "body",
  inline = false,
  onBack,
  children,
  child,
  class: className,
  ...rest
}: DrawerContentProps = $props();
const env = useConfig();
const size = $derived(
  explicitSize === undefined ? (env().defaults?.DrawerContent?.size ?? "md") : explicitSize,
);
const root = DrawerContext.get("DrawerContent");
let contentElement: HTMLElement | null = $state(null);
let localOpened = $state(root.controller.isOpen());
// Where the browser has no top layer, the open content moves to the end of the page.
const topLayer = useTopLayer(() => root.controller.isModal());
const target = $derived(inline || topLayer.current ? undefined : to);
useOutsidePress(
  () => [contentElement, root.triggerElement],
  root.controller,
  () => root.controller.isOpen(),
  () => onInteractOutside,
);
useFocusMoves({
  open: () => topLayer.known && root.controller.isOpen(),
  content: () => contentElement,
  layer: () => ({
    anchor: root.controller.isAnchored()
      ? root.controller.getAnchor(root.triggerElement)
      : undefined,
    side: root.controller.getAnchorSide(),
    align: root.controller.getAnchorAlign(),
    offset: 8,
    modal: root.controller.isModal(),
    lockScroll: root.controller.isModal(),
    onDismiss: () => {
      if (allowsEscape(onEscapeKeyDown)) root.controller.dismiss();
    },
  }),
  show: showOverlay,
});
whileOn(
  () => root.wide !== undefined,
  () => root.controller.watchWide(),
);
whileOn(
  () => root.controller.isOpen(),
  () => root.controller.holdSteps(contentElement),
);
useSync(
  () => step,
  () => root.controller.showStep(contentElement, step),
);
onRise(
  () => root.controller.isOpen(),
  () => {
    localOpened = true;
  },
);
whileOn(
  () => discard && localOpened && !root.controller.isOpen(),
  () =>
    afterExit(contentElement, () => {
      localOpened = false;
    }),
);
whileOn(
  () => root.controller.isOpen() && root.controller.getSide() === "bottom",
  () => root.controller.holdSheet(contentElement),
);
/** The classes of its variants, by prop and value. */
const variants = {
  size: { xs: "wui-drawer--xs", sm: "wui-drawer--sm", md: "", lg: "wui-drawer--lg" },
} as const;
</script>

<!-- In the top layer the content's own ::backdrop stands for it. -->{#if (root.controller.isOpen() || localOpened) && !topLayer.current && root.controller.isModal()}
  <div {...partProps(root.controller.getOverlayProps())} class="wui-drawer-overlay" {@attach portal(target)}></div>
{/if}{#if (root.controller.isOpen() || localOpened) && child}
  {@render child({ props: addStyle({ ...partProps(root.controller.getContentProps({ titled: title !== undefined, onBack: onBack !== undefined ? () => onBack?.() : undefined, onEscapeKeyDown: askOnEscape(onEscapeKeyDown) }), withListener({ tabindex: "-1", ...rest }, "onkeydown", (event: Event) => {
if (root.controller.isModal()) trapFocus(event as KeyboardEvent, contentElement);
})), ...attachment((element) => {
contentElement = element as HTMLElement;
return () => {
contentElement = null;
};
}), class: [
  "wui-drawer",
  (root.controller.getSide() === "left") && "wui-drawer--left",
  (root.controller.getSide() === "right") && "wui-drawer--right",
  (root.controller.getSide() === "top") && "wui-drawer--top",
  (root.controller.getSide() === "bottom") && "wui-drawer--bottom",
  (root.controller.getSide() === "start") && "wui-drawer--start",
  (root.controller.getSide() === "end") && "wui-drawer--end",
  (root.controller.getSide() === "center") && "wui-drawer--center",
  (root.controller.getSide() === "anchor") && "wui-drawer--anchor",
  variants.size[size],
  className,
] }, { transition: (root.state.dragOffset === 0) ? undefined : "none", "--wui-drawer-snap": root.controller.getShares()?.now, "--wui-drawer-low": root.controller.getShares()?.lowest }) })}
{/if}{#if (root.controller.isOpen() || localOpened) && !child}
  <dialog
    {...partProps(root.controller.getContentProps({ titled: title !== undefined, onBack: onBack !== undefined ? () => onBack?.() : undefined, onEscapeKeyDown: askOnEscape(onEscapeKeyDown) }), withListener({ tabindex: "-1", ...rest }, "onkeydown", (event: Event) => {
    if (root.controller.isModal()) trapFocus(event as KeyboardEvent, contentElement);
    }))}
    bind:this={contentElement}
    class={[
      "wui-drawer",
      (root.controller.getSide() === "left") && "wui-drawer--left",
      (root.controller.getSide() === "right") && "wui-drawer--right",
      (root.controller.getSide() === "top") && "wui-drawer--top",
      (root.controller.getSide() === "bottom") && "wui-drawer--bottom",
      (root.controller.getSide() === "start") && "wui-drawer--start",
      (root.controller.getSide() === "end") && "wui-drawer--end",
      (root.controller.getSide() === "center") && "wui-drawer--center",
      (root.controller.getSide() === "anchor") && "wui-drawer--anchor",
      variants.size[size],
      className,
    ]}
    style:transition={(root.state.dragOffset === 0) ? undefined : "none"}
    style:--wui-drawer-snap={root.controller.getShares()?.now}
    style:--wui-drawer-low={root.controller.getShares()?.lowest}
    {@attach portal(target)}
    {@attach diagnosed({"overlay":["Drawer"]})}
  >
    {#if (title !== undefined) || onBack !== undefined}
      <div {...partProps(root.controller.getBarProps())} class="wui-drawer__bar">
        {#if onBack !== undefined}
          <button
            {...partProps(root.controller.getBackProps(() => onBack?.()), { "aria-label": stringsOf(env, "drawer", drawerDefaults).back })}
            class="wui-drawer__back"
          >
            <Glyph name="chevron-left" />
          </button>
        {/if}{#if title !== undefined}
          <h2
            {...partProps(root.controller.getTitleProps())}
            class={[
              "wui-drawer__title",
              (titleLines !== undefined) && "wui-drawer__title--lines",
            ]}
            style:--wui-lines={titleLines}
          >
            {title}
          </h2>
        {/if}
      </div>
    {/if}{@render children?.()}
  </dialog>
{/if}
