<!-- Generated from packages/core/src/blueprint/components/button-group.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated ee647ebd71d4fc68 -->
<!--
@component
A row of buttons that belong together: an ARIA group, not a toolbar (no arrow keys). Its buttons take its size while they have none of their own.
-->
<script lang="ts">
import { semanticPart } from "@weiui/core";
import { ButtonGroupContext } from "./context.ts";
import { type ButtonGroupProps } from "./types.ts";

let {
  orientation = "horizontal",
  variant = "attached",
  size,
  children,
  child,
  class: className,
  ...rest
}: ButtonGroupProps = $props();
ButtonGroupContext.set({
  get size() {
    return size;
  },
});
</script>

{#if child}
  {@render child({ props: { role: "group", ...semanticPart("button-group", "root"), ...rest, "data-orientation": orientation, "data-variant": variant, class: [
    "wui-button-group",
    (orientation === "vertical") && "wui-button-group--vertical",
    (variant === "spaced") && "wui-button-group--spaced",
    className,
  ] } })}
{:else}
  <div
    role="group"
    {...semanticPart("button-group", "root")}
    {...rest}
    data-orientation={orientation}
    data-variant={variant}
    class={[
      "wui-button-group",
      (orientation === "vertical") && "wui-button-group--vertical",
      (variant === "spaced") && "wui-button-group--spaced",
      className,
    ]}
  >
    {@render children?.()}
  </div>
{/if}
