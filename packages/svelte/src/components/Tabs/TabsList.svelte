<!-- Generated from packages/core/src/blueprint/components/tabs.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 72ec88274f132ec0 -->
<!--
@component
The list of tabs: name it with `aria-label` or `aria-labelledby`, on it or on the tabs.
-->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { TabsContext } from "./context.ts";
import { type TabsListProps } from "./types.ts";

let {
  children,
  child,
  "aria-label": ariaLabelAttribute,
  "aria-labelledby": ariaLabelledbyAttribute,
  "aria-describedby": ariaDescribedbyAttribute,
  class: className,
  ...rest
}: TabsListProps = $props();
const root = TabsContext.get("TabsList");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getListProps(), { "aria-label": ariaLabelAttribute ?? (root.ariaLabelAttribute ?? undefined), "aria-labelledby": ariaLabelledbyAttribute ?? (((ariaLabelAttribute ?? undefined) !== undefined) ? undefined : (root.ariaLabelledbyAttribute ?? undefined)), "aria-describedby": ariaDescribedbyAttribute ?? (root.ariaDescribedbyAttribute ?? undefined), ...rest }), class: ["wui-tabs__list", className] } })}
{:else}
  <div
    {...partProps(root.controller.getListProps(), { "aria-label": ariaLabelAttribute ?? (root.ariaLabelAttribute ?? undefined), "aria-labelledby": ariaLabelledbyAttribute ?? (((ariaLabelAttribute ?? undefined) !== undefined) ? undefined : (root.ariaLabelledbyAttribute ?? undefined)), "aria-describedby": ariaDescribedbyAttribute ?? (root.ariaDescribedbyAttribute ?? undefined), ...rest })}
    class={["wui-tabs__list", className]}
  >
    {@render children?.()}
  </div>
{/if}
