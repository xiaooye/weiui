<!-- Generated from packages/core/src/blueprint/components/stack.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 7f69c44b9aefd297 -->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { addStyle } from "../../binding/core.svelte.ts";
import { type StackProps } from "./types.ts";

let {
  gap,
  direction = "column",
  wrap = false,
  children,
  child,
  class: className,
  ...rest
}: StackProps = $props();
/** The classes of its variants, by prop and value. */
const variants = { direction: { column: "", row: "wui-stack--row" } } as const;
</script>

{#if child}
  {@render child({ props: addStyle({ ...semanticPart("stack", "root"), ...rest, class: [
    "wui-stack",
    variants.direction[direction],
    wrap && "wui-stack--wrap",
    className,
  ] }, { gap: gap === undefined ? undefined : `var(--wui-spacing-${gap})` }) })}
{:else}
  <div
    {...semanticPart("stack", "root")}
    {...rest}
    class={[
      "wui-stack",
      variants.direction[direction],
      wrap && "wui-stack--wrap",
      className,
    ]}
    style:gap={gap === undefined ? undefined : `var(--wui-spacing-${gap})`}
  >
    {@render children?.()}
  </div>
{/if}
