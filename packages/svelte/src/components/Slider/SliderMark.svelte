<!-- Generated from packages/core/src/blueprint/components/slider.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 0ce8880de81ddc46 -->
<!--
@component
A mark on the track at `value`; its content, if any, is its label.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { SliderContext } from "./context.ts";
import { type SliderMarkProps } from "./types.ts";

let { value, children, class: className, ...rest }: SliderMarkProps = $props();
const root = SliderContext.get("SliderMark");
</script>

<div
  {...partProps(root.controller.getMarkProps(value), rest)}
  class={["wui-slider__mark", className]}
>
  {#if children !== undefined}
    <span class="wui-slider__mark-label">
      {@render children?.()}
    </span>
  {/if}
</div>
