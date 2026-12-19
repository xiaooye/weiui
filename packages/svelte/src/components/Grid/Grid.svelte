<!-- Generated from packages/core/src/blueprint/components/grid.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 44c24d294a828a58 -->
<!--
@component
Lays its children out in rows and columns, as a grid container.
-->
<script lang="ts">
import { cssValue, gridTracks, semanticPart } from "@weiui/core";
import { addStyle } from "../../binding/core.svelte.ts";
import { type GridProps } from "./types.ts";

let {
  columns,
  rows,
  templateColumns,
  templateRows,
  templateAreas,
  autoFlow,
  autoColumns,
  autoRows,
  gap,
  rowGap,
  columnGap,
  justifyItems,
  alignItems,
  justifyContent,
  alignContent,
  inline = false,
  children,
  child,
  class: className,
  ...rest
}: GridProps = $props();
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("grid", "root"), ...rest, "data-auto-flow": autoFlow, "data-gap": gap, "data-row-gap": rowGap, "data-column-gap": columnGap, "data-justify-items": justifyItems, "data-align-items": alignItems, "data-justify-content": justifyContent, "data-align-content": alignContent, "data-inline": inline ? "" : undefined, class: ["wui-grid", className] }, { "grid-template-columns": gridTracks(templateColumns, columns), "grid-template-rows": gridTracks(templateRows, rows), "grid-template-areas": cssValue(templateAreas), "grid-auto-columns": cssValue(autoColumns), "grid-auto-rows": cssValue(autoRows) }) })}
{:else}
  <div
    {...semanticPart("grid", "root")}
    {...rest}
    data-auto-flow={autoFlow}
    data-gap={gap}
    data-row-gap={rowGap}
    data-column-gap={columnGap}
    data-justify-items={justifyItems}
    data-align-items={alignItems}
    data-justify-content={justifyContent}
    data-align-content={alignContent}
    data-inline={inline ? "" : undefined}
    class={["wui-grid", className]}
    style:grid-template-columns={gridTracks(templateColumns, columns)}
    style:grid-template-rows={gridTracks(templateRows, rows)}
    style:grid-template-areas={cssValue(templateAreas)}
    style:grid-auto-columns={cssValue(autoColumns)}
    style:grid-auto-rows={cssValue(autoRows)}
  >
    {@render children?.()}
  </div>
{/if}
