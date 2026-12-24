<!-- Generated from packages/core/src/blueprint/components/popover.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated b6874d626b7b9796 -->
<!--
@component
The popover's content, a dialog: name it with `aria-label` or `aria-labelledby`.
-->
<script lang="ts">
import { showOverlay, trapFocus } from "@weiui/core";
import { attachment, partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import {
  allowsEscape,
  askOnEscape,
  useFocusMoves,
  useOutsidePress,
  useScrollOutside,
} from "../../binding/page.svelte.ts";
import { PopoverContext } from "./context.ts";
import { type PopoverContentProps } from "./types.ts";

let {
  onInteractOutside,
  onEscapeKeyDown,
  onOpenAutoFocus,
  onCloseAutoFocus,
  children,
  child,
  class: className,
  ...rest
}: PopoverContentProps = $props();
const root = PopoverContext.get("PopoverContent");
let contentElement: HTMLElement | null = $state(null);
useOutsidePress(
  () => [contentElement],
  root.controller,
  () => root.controller.isOpen(),
  () => onInteractOutside,
);
useScrollOutside(
  () => contentElement,
  () => root.controller.scrollOutside(),
  () => root.controller.isOpen(),
);
useFocusMoves({
  open: () => root.controller.isOpen(),
  content: () => contentElement,
  askEnter: () => onOpenAutoFocus,
  askBack: () => onCloseAutoFocus,
  layer: () => ({
    anchored: true,
    side: root.side,
    align: root.align,
    offset: root.offset,
    padding: root.collisionPadding,
    onDismiss: () => {
      if (allowsEscape(onEscapeKeyDown)) root.controller.close();
    },
  }),
  show: showOverlay,
});
</script>

{#if root.controller.isOpen()}
  {#if child}
    {@render child({ props: { ...partProps(root.controller.getContentProps({ onEscapeKeyDown: askOnEscape(onEscapeKeyDown) }), withListener(rest, "onkeydown", (event: Event) => {
    if (root.controller.isModal()) trapFocus(event as KeyboardEvent, contentElement);
    })), ...attachment((element) => {
    contentElement = element as HTMLElement;
    return () => {
    contentElement = null;
    };
    }), class: ["wui-popover__content", className] } })}
  {:else}
    <div
      {...partProps(root.controller.getContentProps({ onEscapeKeyDown: askOnEscape(onEscapeKeyDown) }), withListener(rest, "onkeydown", (event: Event) => {
      if (root.controller.isModal()) trapFocus(event as KeyboardEvent, contentElement);
      }))}
      bind:this={contentElement}
      class={["wui-popover__content", className]}
      {@attach diagnosed({"overlay":["Popover"]})}
    >
      {@render children?.()}
    </div>
  {/if}
{/if}
