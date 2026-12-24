<!-- Generated from packages/core/src/blueprint/components/select.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 94e08dc50d9af4f0 -->
<script lang="ts">
import { labelOf, showOverlay } from "@weiui/core";
import { attachment, partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useOutsidePress, useOverlayLayer } from "../../binding/page.svelte.ts";
import { SelectContext } from "./context.ts";
import { type SelectContentProps } from "./types.ts";

let {
  onInteractOutside,
  children,
  child,
  class: className,
  ...rest
}: SelectContentProps = $props();
const root = SelectContext.get("SelectContent");
let contentElement: HTMLElement | null = $state(null);
useOutsidePress(
  () => [contentElement, root.triggerElement],
  root.controller,
  () => root.controller.isOpen(),
  () => onInteractOutside,
);
useOverlayLayer(
  () => root.controller.isOpen(),
  () => contentElement,
  () => ({
    anchor: root.triggerElement,
    offset: 4,
    matchWidth: true,
    onDismiss: () => root.controller.close(),
  }),
  showOverlay,
);
</script>

<!-- Closed, it stays on the page, hidden: its items are known before it opens. -->{#if child}
  {@render child({ props: { ...(root.controller.isOpen() ? partProps(root.controller.getContentProps(labelOf(root.triggerElement)), withListener(rest, "onmousedown", (event: Event) => event.preventDefault())) : { hidden: true }), ...attachment((element) => {
  contentElement = element as HTMLElement;
  return () => {
  contentElement = null;
  };
  }), class: root.controller.isOpen() ? ["wui-select__content", className] : undefined } })}
{:else}
  <div
    {...(root.controller.isOpen() ? partProps(root.controller.getContentProps(labelOf(root.triggerElement)), withListener(rest, "onmousedown", (event: Event) => event.preventDefault())) : { hidden: true })}
    bind:this={contentElement}
    class={root.controller.isOpen() ? ["wui-select__content", className] : undefined}
    {@attach diagnosed({"overlay":["Select"]})}
  >
    {@render children?.()}
  </div>
{/if}
