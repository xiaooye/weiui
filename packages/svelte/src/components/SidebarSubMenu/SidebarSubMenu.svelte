<!-- Generated from packages/core/src/blueprint/components/sidebar-submenu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 4e2f99173b80dddb -->
<script lang="ts">
import { createSidebarSubmenuController } from "@weiui/core";
import { bindController, ownerModel, partProps } from "../../binding/core.svelte.ts";
import { SidebarSubMenuContext } from "./context.ts";
import { type SidebarSubMenuProps } from "./types.ts";

let {
  id,
  open = $bindable(),
  defaultOpen = false,
  label,
  onOpenChange,
  icon,
  children,
  class: className,
  ...rest
}: SidebarSubMenuProps = $props();
const generatedId = $props.id();
const openModel = ownerModel(
  () => open,
  (next) => (open = next),
);
const binding = bindController(() =>
  createSidebarSubmenuController({
    id: id ?? generatedId,
    open: () => openModel.current,
    defaultOpen: defaultOpen,
    onOpenChange: (next) => {
      const value = next;
      openModel.set(value);
      onOpenChange?.(value);
    },
    closedContent: "unmounted",
  }),
);
SidebarSubMenuContext.set(binding);
</script>

<div
  {...partProps(binding.controller.getRootProps(), rest)}
  class={["wui-sidebar__submenu", className]}
>
  <button
    {...partProps(binding.controller.getTriggerProps())}
    class={["wui-sidebar__item", "wui-sidebar__submenu-trigger"]}
  >
    {#if icon !== undefined}
      <span aria-hidden="true" class="wui-sidebar__icon">
        {@render icon?.()}
      </span>
    {/if}<span class="wui-sidebar__label">
      {#if typeof label === "function"}
        {@render label()}
      {:else}
        {(typeof label === "function" ? undefined : label)}
      {/if}
    </span><span
      {...partProps(binding.controller.getIndicatorProps())}
      class="wui-sidebar__submenu-chevron"
    >
      ▸
    </span>
  </button>{#if binding.controller.isOpen()}
    <div
      {...partProps(binding.controller.getContentProps())}
      class="wui-sidebar__submenu-children"
    >
      {@render children?.()}
    </div>
  {/if}
</div>
