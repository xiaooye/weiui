<!-- Generated from packages/core/src/blueprint/components/dialog.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated dc057b196c9d44b1 -->
<script lang="ts">
import { showUnanchoredOverlay, trapFocus } from "@weiui/core";
import { useConfig } from "../../binding/config.svelte.ts";
import { attachment, partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import {
  allowsEscape,
  askOnEscape,
  portal,
  useFocusMoves,
  useOutsidePress,
  useTopLayer,
} from "../../binding/page.svelte.ts";
import { DialogContext } from "./context.ts";
import { type DialogContentProps } from "./types.ts";

let {
  onInteractOutside,
  onEscapeKeyDown,
  size: explicitSize,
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
const root = DialogContext.get("DialogContent");
let contentElement: HTMLElement | null = $state(null);
// Where the browser has no top layer, the open content moves to the end of the page.
const topLayer = useTopLayer(() => root.controller.isModal());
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
    modal: root.controller.isModal(),
    lockScroll: root.controller.isModal(),
    onDismiss: () => {
      if (allowsEscape(onEscapeKeyDown)) root.controller.close();
    },
  }),
  show: showUnanchoredOverlay,
});
/** The classes of its variants, by prop and value. */
const variants = {
  size: {
    sm: "wui-dialog__content--sm",
    md: "wui-dialog__content--md",
    lg: "wui-dialog__content--lg",
    full: "wui-dialog__content--full",
  },
} as const;
</script>

<!-- In the top layer the content's own ::backdrop stands for it. -->{#if root.controller.isOpen() && !topLayer.current && root.controller.isModal()}
  <div {...partProps(root.controller.getOverlayProps())} class="wui-dialog__overlay" {@attach portal(target)}></div>
{/if}{#if root.controller.isOpen() && child}
  {@render child({ props: { ...partProps(root.controller.getContentProps({ onEscapeKeyDown: askOnEscape(onEscapeKeyDown) }), withListener({ tabindex: "-1", ...rest }, "onkeydown", (event: Event) => {
if (root.controller.isModal()) trapFocus(event as KeyboardEvent, contentElement);
})), ...attachment((element) => {
contentElement = element as HTMLElement;
return () => {
contentElement = null;
};
}), class: ["wui-dialog__content", variants.size[size], className] } })}
{/if}{#if root.controller.isOpen() && !child}
  <dialog
    {...partProps(root.controller.getContentProps({ onEscapeKeyDown: askOnEscape(onEscapeKeyDown) }), withListener({ tabindex: "-1", ...rest }, "onkeydown", (event: Event) => {
    if (root.controller.isModal()) trapFocus(event as KeyboardEvent, contentElement);
    }))}
    bind:this={contentElement}
    class={["wui-dialog__content", variants.size[size], className]}
    {@attach portal(target)}
    {@attach diagnosed({"overlay":["Dialog","DialogTitle"]})}
  >
    {@render children?.()}
  </dialog>
{/if}
