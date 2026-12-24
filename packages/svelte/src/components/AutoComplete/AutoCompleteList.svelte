<!-- Generated from packages/core/src/blueprint/components/autocomplete.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 7360a6474ef4e639 -->
<!--
@component
The open list, which the autocomplete renders itself and fills: the listbox of the options the text leaves, and beside it the loading status or what it says when none is left.
-->
<script lang="ts">
import { showOverlay } from "@weiui/core";
import { attachment, withListener } from "../../binding/core.svelte.ts";
import { diagnosed } from "../../binding/diagnostics.svelte.ts";
import { useOutsidePress, useOverlayLayer } from "../../binding/page.svelte.ts";
import { AutoCompleteContext } from "./context.ts";
import { type AutoCompleteListProps } from "./types.ts";

let { children, child, class: className, ...rest }: AutoCompleteListProps = $props();
const root = AutoCompleteContext.get("AutoCompleteList");
let elementElement: HTMLElement | null = $state(null);
useOutsidePress(
  () => [elementElement, root.wrapperElement],
  root.controller,
  () => root.controller.isOpen(),
  () => root.onInteractOutside,
);
useOverlayLayer(
  () => root.controller.isOpen(),
  () => elementElement,
  () => ({
    anchor: root.inputElement,
    offset: 4,
    matchWidth: true,
    onDismiss: () => root.controller.close(),
  }),
  showOverlay,
);
</script>

{#if child}
  {@render child({ props: { ...withListener(rest, "onmousedown", (event: Event) => event.preventDefault()), ...attachment((element) => {
  elementElement = element as HTMLElement;
  return () => {
  elementElement = null;
  };
  }), class: ["wui-autocomplete__list", className] } })}
{:else}
  <div
    {...withListener(rest, "onmousedown", (event: Event) => event.preventDefault())}
    bind:this={elementElement}
    class={["wui-autocomplete__list", className]}
    {@attach diagnosed({"overlay":["AutoComplete"]})}
  >
    {@render children?.()}
  </div>
{/if}
