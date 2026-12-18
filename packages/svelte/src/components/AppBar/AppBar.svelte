<!-- Generated from packages/core/src/blueprint/components/app-bar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated adad6586383a9cc8 -->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { type AppBarProps } from "./types.ts";

let {
  position = "sticky",
  color = "surface",
  children,
  child,
  class: className,
  ...rest
}: AppBarProps = $props();
</script>

{#if child}
  {@render child({ props: { ...semanticPart("app-bar", "root"), ...rest, "data-position": position, "data-color": color, class: ["wui-app-bar", className] } })}
{:else}
  <header
    {...semanticPart("app-bar", "root")}
    {...rest}
    data-position={position}
    data-color={color}
    class={["wui-app-bar", className]}
  >
    {@render children?.()}
  </header>
{/if}
