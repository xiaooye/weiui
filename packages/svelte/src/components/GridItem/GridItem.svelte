<!-- Generated from packages/core/src/blueprint/components/grid-item.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 1b43ae0fcd529e08 -->
<!--
@component
One item of a grid, with its own placement and alignment.
-->
<script lang="ts">
import { atLine, atSizes, atValue, semanticPart } from "@weiui/core";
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
  at,
  children,
  child,
  class: className,
  ...rest
}: GridItemProps = $props();
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("grid-item", "root"), ...rest, "data-at": atSizes(at), "data-justify-self": justifySelf, "data-align-self": alignSelf, class: ["wui-grid__item", className] }, { "grid-column": atLine(at, "column", column, columnSpan, area), "grid-row": atLine(at, "row", row, rowSpan, area), "justify-self": atValue(at, "justifySelf", justifySelf, "auto"), "align-self": atValue(at, "alignSelf", alignSelf, "auto") }) })}
{:else}
  <div
    {...semanticPart("grid-item", "root")}
    {...rest}
    data-at={atSizes(at)}
    data-justify-self={justifySelf}
    data-align-self={alignSelf}
    class={["wui-grid__item", className]}
    style:grid-column={atLine(at, "column", column, columnSpan, area)}
    style:grid-row={atLine(at, "row", row, rowSpan, area)}
    style:justify-self={atValue(at, "justifySelf", justifySelf, "auto")}
    style:align-self={atValue(at, "alignSelf", alignSelf, "auto")}
  >
    {@render children?.()}
  </div>
{/if}
