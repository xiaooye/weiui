<!-- Generated from packages/core/src/blueprint/components/menu.ts by packages/svelte/scripts/generate.ts: change the blueprint, not this file. -->
<!-- @generated 85fc11649822d0b4 -->
<script lang="ts">
import { formatShortcut, isShortcutDefinition } from "@weiui/core";
import { partProps } from "../../binding/core.svelte.ts";
import { useWeiUI } from "../../binding/provider.svelte.ts";
import { MenuContentItems, MenuContext } from "./context.ts";
import { type MenuItemProps } from "./types.ts";

let {
  disabled = false,
  shortcut,
  onSelect,
  children,
  class: className,
  ...rest
}: MenuItemProps = $props();
const env = useWeiUI();
const root = MenuContext.get("MenuItem");
const item = MenuContentItems.get("MenuItem").register(() => ({ disabled }));
</script>

<div
  {...partProps(root.controller.getItemProps(item.index, { disabled: disabled, onSelect: () => onSelect?.() }), rest)}
  class={["wui-menu__item", className]}
  {@attach item.attach}
>
  {#if shortcut !== undefined}
    <span class="wui-menu__label">
      {@render children?.()}
    </span>{#if shortcut !== undefined}
      <span class="wui-menu__shortcut">
        {#if isShortcutDefinition(shortcut)}
          <span aria-hidden="true">
            {formatShortcut(shortcut, env.platform(), env.strings("kbd"), env.format())?.text}
          </span><span class="wui-sr-only">
            {formatShortcut(shortcut, env.platform(), env.strings("kbd"), env.format())?.label}
          </span>
        {:else}
          {shortcut}
        {/if}
      </span>
    {/if}
  {:else}
    {@render children?.()}
  {/if}
</div>
