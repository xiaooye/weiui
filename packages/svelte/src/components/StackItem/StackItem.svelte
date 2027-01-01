<!-- Generated from packages/core/src/blueprint/components/stack-item.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated a54ae24ddaefc64b -->
<!--
@component
One item of a stack, with its own flex properties.
-->
<script lang="ts">
import { atBasis, atNumber, atSizes, atValue, semanticPart } from "@weiui/core";
import { addStyle } from "../../binding/core.svelte.ts";
import { type StackItemProps } from "./types.ts";

let {
  grow,
  shrink,
  basis,
  alignSelf,
  at,
  children,
  child,
  class: className,
  ...rest
}: StackItemProps = $props();
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("stack-item", "root"), ...rest, "data-at": atSizes(at), "data-basis": basis, "data-align-self": alignSelf, class: ["wui-stack__item", className] }, { "flex-grow": atNumber(at, "grow", grow, "0"), "flex-shrink": atNumber(at, "shrink", shrink, "1"), "flex-basis": atBasis(at, basis), "align-self": atValue(at, "alignSelf", alignSelf, "auto") }) })}
{:else}
  <div
    {...semanticPart("stack-item", "root")}
    {...rest}
    data-at={atSizes(at)}
    data-basis={basis}
    data-align-self={alignSelf}
    class={["wui-stack__item", className]}
    style:flex-grow={atNumber(at, "grow", grow, "0")}
    style:flex-shrink={atNumber(at, "shrink", shrink, "1")}
    style:flex-basis={atBasis(at, basis)}
    style:align-self={atValue(at, "alignSelf", alignSelf, "auto")}
  >
    {@render children?.()}
  </div>
{/if}
