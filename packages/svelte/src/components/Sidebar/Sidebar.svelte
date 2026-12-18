<!-- Generated from packages/core/src/blueprint/components/sidebar.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 8ac31ddef8ffc22c -->
<script lang="ts">
import { createSidebarController } from "@weiui/core";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { SidebarContext } from "./context.ts";
import { type SidebarProps } from "./types.ts";

let {
  id,
  collapsed = $bindable(),
  defaultCollapsed = false,
  onCollapsedChange,
  children,
  child,
  class: className,
  ...rest
}: SidebarProps = $props();
const generatedId = $props.id();
const collapsedModel = ownerModel(
  () => collapsed,
  (next) => (collapsed = next),
);
const binding = bindController(() =>
  createSidebarController({
    id: id ?? generatedId,
    collapsed: () => collapsedModel.current,
    defaultCollapsed: defaultCollapsed,
    onCollapsedChange: (next) => {
      const value = next;
      collapsedModel.set(value);
      onCollapsedChange?.(value);
    },
  }),
);
SidebarContext.set(binding);
</script>

{#if child}
  {@render child({ props: { ...partProps(binding.controller.getRootProps(), rest), class: ["wui-sidebar", className] } })}
{:else}
  <aside
    {...partProps(binding.controller.getRootProps(), rest)}
    class={["wui-sidebar", className]}
  >
    {@render children?.()}
  </aside>
{/if}
