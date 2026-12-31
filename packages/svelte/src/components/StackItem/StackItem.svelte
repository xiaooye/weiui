<!-- Generated from packages/core/src/blueprint/components/stack-item.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated b187f6d43a1c7675 -->
<!--
@component
One item of a stack, with its own flex properties.
-->
<script lang="ts">
import { atNumber, atSizes, atValue, semanticPart } from "@weiui/core";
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
  {@render child({ props: addStyle({ ...semanticPart("stack-item", "root"), ...rest, "data-at": atSizes(at), "data-basis": basis, "data-align-self": alignSelf, class: ["wui-stack__item", className] }, { "flex-grow": atNumber(at, "grow", grow, "0"), "flex-shrink": atNumber(at, "shrink", shrink, "1"), "flex-basis": atValue(at, "basis", basis, "auto"), "align-self": atValue(at, "alignSelf", alignSelf, "auto") }) })}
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
    style:flex-basis={atValue(at, "basis", basis, "auto")}
    style:align-self={atValue(at, "alignSelf", alignSelf, "auto")}
  >
    {@render children?.()}
  </div>
{/if}
