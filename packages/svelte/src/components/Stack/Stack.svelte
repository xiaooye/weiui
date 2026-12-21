<!-- Generated from packages/core/src/blueprint/components/stack.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 3af7e8cc420837ac -->
<!--
@component
Lays its children out in one direction, as a flex container.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type StackProps } from "./types.ts";

let {
  direction = "column",
  wrap = "nowrap",
  gap,
  rowGap,
  columnGap,
  justifyContent,
  alignItems,
  alignContent,
  inline = false,
  children,
  child,
  class: className,
  ...rest
}: StackProps = $props();
</script>

{#if child}
  {@render child({ props: { ...semanticPart("stack", "root"), ...rest, "data-direction": direction, "data-wrap": wrap, "data-gap": gap, "data-row-gap": rowGap, "data-column-gap": columnGap, "data-justify-content": justifyContent, "data-align-items": alignItems, "data-align-content": alignContent, "data-inline": inline ? "" : undefined, class: ["wui-stack", className] } })}
{:else}
  <div
    {...semanticPart("stack", "root")}
    {...rest}
    data-direction={direction}
    data-wrap={wrap}
    data-gap={gap}
    data-row-gap={rowGap}
    data-column-gap={columnGap}
    data-justify-content={justifyContent}
    data-align-items={alignItems}
    data-align-content={alignContent}
    data-inline={inline ? "" : undefined}
    class={["wui-stack", className]}
  >
    {@render children?.()}
  </div>
{/if}
