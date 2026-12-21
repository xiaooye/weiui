<!-- Generated from packages/core/src/blueprint/components/grid-item.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 420a763a904eacd7 -->
<!--
@component
One item of a grid, with its own placement and alignment.
-->
<script lang="ts">
import { gridLine, semanticPart } from "@weiui/core";
import { addStyle } from "../../binding/core.svelte.ts";
import { type GridItemProps } from "./types.ts";

let {
  column,
  row,
  columnSpan,
  rowSpan,
  area,
  justifySelf,
  alignSelf,
  children,
  child,
  class: className,
  ...rest
}: GridItemProps = $props();
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("grid-item", "root"), ...rest, "data-justify-self": justifySelf, "data-align-self": alignSelf, class: ["wui-grid__item", className] }, { "grid-column": gridLine(column, columnSpan, area), "grid-row": gridLine(row, rowSpan, area) }) })}
{:else}
  <div
    {...semanticPart("grid-item", "root")}
    {...rest}
    data-justify-self={justifySelf}
    data-align-self={alignSelf}
    class={["wui-grid__item", className]}
    style:grid-column={gridLine(column, columnSpan, area)}
    style:grid-row={gridLine(row, rowSpan, area)}
  >
    {@render children?.()}
  </div>
{/if}
