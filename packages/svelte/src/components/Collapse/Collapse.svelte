<!-- Generated from packages/core/src/blueprint/components/collapse.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 4e44f4eb34ec8f9e -->
<!--
@component
Opens and closes a part of the page in its place, what stands below moving along. The button that opens it is yours: give that `aria-expanded`, and `aria-controls` with this one's `id`.
-->
<script lang="ts">
import { semanticPart, settleCollapse } from "@weiui/core";
import { onRise, useSync } from "../../binding/page.svelte.ts";
import { type CollapseProps } from "./types.ts";

let {
  open = false,
  maxAnimated = 240,
  children,
  class: className,
  ...rest
}: CollapseProps = $props();
let elementElement: HTMLElement | null = $state(null);
let localOpened = $state(open);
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
</script>

<div
  {...semanticPart("collapse", "root", { state: open ? "open" : "closed" })}
  {...rest}
  inert={!open}
  bind:this={elementElement}
  class={["wui-collapse", className]}
>
  <div class="wui-collapse__content">
    {#if open || localOpened}
      {@render children?.()}
    {/if}
  </div>
</div>
