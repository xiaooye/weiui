<!-- Generated from packages/core/src/blueprint/components/dialog.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 5fba3f21d1031b81 -->
<script lang="ts">
import {
  afterExit,
  keepShellDock,
  showUnanchoredOverlay,
  trapFocus,
  watchSheetDrag,
} from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { attachment, partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import {
  allowsEscape,
  askOnEscape,
  onRise,
  portal,
  useFocusMoves,
  useOutsidePress,
  useTopLayer,
  whileOn,
} from "../../binding/page.svelte.ts";
import { DialogContext } from "./context.ts";
import { type DialogContentProps } from "./types.ts";

let {
  tone,
  keepDock = false,
  swipeable = true,
  onInteractOutside,
  onEscapeKeyDown,
  size: explicitSize,
  placement: explicitPlacement,
  to = "body",
  inline = false,
  children,
  child,
  class: className,
  ...rest
}: DialogContentProps = $props();
const env = useConfig();
const size = $derived(
  explicitSize === undefined ? (env().defaults?.DialogContent?.size ?? "md") : explicitSize,
);
const placement = $derived(
  explicitPlacement === undefined
    ? (env().defaults?.DialogContent?.placement ?? "center")
    : explicitPlacement,
);
const root = DialogContext.get("DialogContent");
let contentElement: HTMLElement | null = $state(null);
let localOpened = $state(root.controller.isOpen());
// Where the browser has no top layer, the open content moves to the end of the page.
const topLayer = useTopLayer(() => root.controller.isModal() && !keepDock);
const target = $derived(inline || topLayer.current ? undefined : to);
useOutsidePress(
  () => [contentElement],
  root.controller,
  () => root.controller.isOpen(),
  () => onInteractOutside,
);
useFocusMoves({
  open: () => topLayer.known && root.controller.isOpen(),
  content: () => contentElement,
  layer: () => ({
    modal: root.controller.isModal() && !keepDock,
    lockScroll: root.controller.isModal(),
    onDismiss: () => {
      if (allowsEscape(onEscapeKeyDown)) root.controller.close();
    },
  }),
  show: showUnanchoredOverlay,
});
whileOn(
  () => root.controller.isOpen() && keepDock,
  () => keepShellDock(contentElement),
);
whileOn(
  () => root.controller.isOpen() && size === "screen" && swipeable,
  () => watchSheetDrag(contentElement, root.controller.close),
);
onRise(
  () => root.controller.isOpen() && (size === "screen" || placement === "top"),
  () => {
    localOpened = true;
  },
);
whileOn(
  () => (size === "screen" || placement === "top") && localOpened && !root.controller.isOpen(),
  () =>
    afterExit(contentElement, () => {
      localOpened = false;
    }),
);
/** The classes of its variants, by prop and value. */
const variants = {
  size: {
    sm: "wui-dialog__content--sm",
    md: "wui-dialog__content--md",
    lg: "wui-dialog__content--lg",
    full: "wui-dialog__content--full",
    screen: "wui-dialog__content--screen",
  },
  placement: { center: "", top: "wui-dialog__content--top" },
} as const;
</script>

<!-- In the top layer the content's own ::backdrop stands for it. -->{#if (root.controller.isOpen() || (((size === "screen") || (placement === "top")) && localOpened)) && !topLayer.current && (root.controller.isModal() && (!keepDock))}
  <div {...partProps(root.controller.getOverlayProps())} class="wui-dialog__overlay" {@attach portal(target)}></div>
{/if}{#if (root.controller.isOpen() || (((size === "screen") || (placement === "top")) && localOpened)) && child}
  {@render child({ props: { ...partProps(root.controller.getContentProps({ modal: root.controller.isModal() && (!keepDock), onEscapeKeyDown: askOnEscape(onEscapeKeyDown) }), withListener({ tabindex: "-1", ...rest }, "onkeydown", (event: Event) => {
if (root.controller.isModal() && (!keepDock)) trapFocus(event as KeyboardEvent, contentElement);
})), ...attachment((element) => {
contentElement = element as HTMLElement;
return () => {
contentElement = null;
};
}), class: [
  "wui-dialog__content",
  (tone === "dark") && "dark",
  variants.size[size],
  variants.placement[placement],
  className,
] } })}
{/if}{#if (root.controller.isOpen() || (((size === "screen") || (placement === "top")) && localOpened)) && !child}
  <dialog
    {...partProps(root.controller.getContentProps({ modal: root.controller.isModal() && (!keepDock), onEscapeKeyDown: askOnEscape(onEscapeKeyDown) }), withListener({ tabindex: "-1", ...rest }, "onkeydown", (event: Event) => {
    if (root.controller.isModal() && (!keepDock)) trapFocus(event as KeyboardEvent, contentElement);
    }))}
    bind:this={contentElement}
    class={[
      "wui-dialog__content",
      (tone === "dark") && "dark",
      variants.size[size],
      variants.placement[placement],
      className,
    ]}
    {@attach portal(target)}
    {@attach diagnosed({"overlay":["Dialog","DialogTitle"]})}
  >
    {@render children?.()}
  </dialog>
{/if}
