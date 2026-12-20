<!-- Generated from packages/core/src/blueprint/components/combobox.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 7116483114f43a42 -->
<script lang="ts">
import { labelOf, showOverlay } from "@weiui/core";
import { attachment, partProps, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useOutsidePress, useOverlayLayer } from "../../binding/page.svelte.ts";
import { ComboboxContext } from "./context.ts";
import { type ComboboxContentProps } from "./types.ts";

let {
  onInteractOutside,
  children,
  child,
  class: className,
  ...rest
}: ComboboxContentProps = $props();
const root = ComboboxContext.get("ComboboxContent");
let contentElement: HTMLElement | null = $state(null);
useOutsidePress(
  () => [contentElement, root.inputElement],
  root.controller,
  () => root.controller.isOpen(),
  () => onInteractOutside,
);
useOverlayLayer(
  () => root.controller.isOpen(),
  () => contentElement,
  () => ({ anchor: root.inputElement, offset: 4, matchWidth: true }),
  showOverlay,
);
</script>

<!-- Closed, it stays on the page, hidden: its items are known before it opens. -->{#if child}
  {@render child({ props: { ...(root.controller.isOpen() ? partProps(root.controller.getContentProps(labelOf(root.inputElement)), withListener(rest, "onmousedown", (event: Event) => event.preventDefault())) : { hidden: true }), ...attachment((element) => {
  contentElement = element as HTMLElement;
  return () => {
  contentElement = null;
  };
  }), class: root.controller.isOpen() ? ["wui-combobox__content", className] : undefined } })}
{:else}
  <div
    {...(root.controller.isOpen() ? partProps(root.controller.getContentProps(labelOf(root.inputElement)), withListener(rest, "onmousedown", (event: Event) => event.preventDefault())) : { hidden: true })}
    bind:this={contentElement}
    class={root.controller.isOpen() ? ["wui-combobox__content", className] : undefined}
    {@attach diagnosed({"overlay":["Combobox"]})}
  >
    {@render children?.()}
  </div>
{/if}
