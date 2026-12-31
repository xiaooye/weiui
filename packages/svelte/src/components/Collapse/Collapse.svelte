<!-- Generated from packages/core/src/blueprint/components/collapse.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated b5d3b5a2ff030d9a -->
<!--
@component
Opens and closes a part of the page in its place, what stands below moving along. The button that opens it is yours: give that `aria-expanded`, and `aria-controls` with this one's `id`.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { onRise } from "../../binding/page.svelte.ts";
import { type CollapseProps } from "./types.ts";

let { open = false, children, class: className, ...rest }: CollapseProps = $props();
let localOpened = $state(open);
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
  class={["wui-collapse", className]}
>
  <div class="wui-collapse__content">
    {#if open || localOpened}
      {@render children?.()}
    {/if}
  </div>
</div>
