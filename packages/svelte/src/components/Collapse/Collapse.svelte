<!-- Generated from packages/core/src/blueprint/components/collapse.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 9a878f34297e18a6 -->
<!--
@component
Opens and closes a part of the page in its place, what stands below moving along. The button that opens it is yours: give that `aria-expanded`, and `aria-controls` with this one's `id`.
-->
<script lang="ts">
import { afterExit, semanticPart, settleCollapse } from "@weiui/core";
import { onRise, useSync, whileOn } from "../../binding/page.svelte.ts";
import { type CollapseProps } from "./types.ts";

let {
  open = false,
  discard = false,
  maxAnimated = 240,
  children,
  class: className,
  ...rest
}: CollapseProps = $props();
let elementElement: HTMLElement | null = $state(null);
let localOpened = $state(open);
let localDrawn = $state(false);
useSync(
  () => open,
  () => settleCollapse(elementElement, maxAnimated),
);
onRise(
  () => open,
  () => {
    localOpened = true;
  },
);
whileOn(
  () => true,
  () => (localDrawn = true),
);
whileOn(
  () => discard && localOpened && !open,
  () =>
    afterExit(elementElement, () => {
      localOpened = false;
    }),
);
</script>

{#if (!discard) || open || localOpened}
  <div
    {...semanticPart("collapse", "root", { state: open ? "open" : "closed" })}
    {...rest}
    inert={open ? undefined : true}
    data-drawn={localDrawn ? "" : undefined}
    bind:this={elementElement}
    class={["wui-collapse", className]}
  >
    <div class="wui-collapse__content">
      {#if open || localOpened}
        {@render children?.()}
      {/if}
    </div>
  </div>
{/if}
