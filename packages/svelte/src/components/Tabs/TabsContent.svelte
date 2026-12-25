<!-- Generated from packages/core/src/blueprint/components/tabs.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated c39889c45832a93d -->
<script lang="ts">
import { partProps } from "../../binding/core.svelte.ts";
import { TabsContext } from "./context.ts";
import { type TabsContentProps } from "./types.ts";

let { value, children, child, class: className, ...rest }: TabsContentProps = $props();
const root = TabsContext.get("TabsContent");
</script>

{#if child}
  {@render child({ props: { ...partProps(root.controller.getContentProps(value), rest), class: [
    "wui-tabs__content",
    (root.variant === "plain") && "wui-tabs__content--plain",
    className,
  ] } })}
{:else}
  <div
    {...partProps(root.controller.getContentProps(value), rest)}
    class={[
      "wui-tabs__content",
      (root.variant === "plain") && "wui-tabs__content--plain",
      className,
    ]}
  >
    {@render children?.()}
  </div>
{/if}
